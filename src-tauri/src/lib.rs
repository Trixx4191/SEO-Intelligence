use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};
use std::net::{IpAddr, ToSocketAddrs};
use std::time::Duration;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct IpGeoResult {
    host: String,
    ip: Option<String>,
    status: String,
    message: Option<String>,
    city: Option<String>,
    region: Option<String>,
    country: Option<String>,
    lat: Option<f64>,
    lng: Option<f64>,
    isp: Option<String>,
    org: Option<String>,
    asn: Option<String>,
    reverse: Option<String>,
    proxy: Option<bool>,
    hosting: Option<bool>,
    confidence: String,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct IpApiResult {
    status: String,
    message: Option<String>,
    query: Option<String>,
    city: Option<String>,
    #[serde(rename = "regionName")]
    region: Option<String>,
    country: Option<String>,
    lat: Option<f64>,
    lon: Option<f64>,
    isp: Option<String>,
    org: Option<String>,
    #[serde(rename = "as")]
    asn: Option<String>,
    reverse: Option<String>,
    proxy: Option<bool>,
    hosting: Option<bool>,
}

#[tauri::command]
async fn resolve_ip_geolocation(hosts: Vec<String>) -> Result<Vec<IpGeoResult>, String> {
    let hosts = sanitize_hosts(hosts);
    if hosts.is_empty() {
        return Ok(Vec::new());
    }

    let resolved_pairs = tauri::async_runtime::spawn_blocking(move || {
        hosts
            .into_iter()
            .map(|host| {
                let ip = resolve_public_ip(&host);
                (host, ip)
            })
            .collect::<Vec<_>>()
    })
    .await
    .map_err(|err| format!("DNS resolver task failed: {err}"))?;

    let ip_queries = resolved_pairs
        .iter()
        .filter_map(|(_, ip)| ip.map(|addr| addr.to_string()))
        .collect::<Vec<_>>();

    let geo_by_ip = if ip_queries.is_empty() {
        HashMap::new()
    } else {
        lookup_ip_batch(ip_queries).await?
    };

    Ok(resolved_pairs
        .into_iter()
        .map(|(host, ip)| {
            if let Some(ip_addr) = ip {
                if let Some(geo) = geo_by_ip.get(&ip_addr.to_string()) {
                    return IpGeoResult {
                        host,
                        ip: Some(ip_addr.to_string()),
                        status: geo.status.clone(),
                        message: geo.message.clone(),
                        city: geo.city.clone(),
                        region: geo.region.clone(),
                        country: geo.country.clone(),
                        lat: geo.lat,
                        lng: geo.lon,
                        isp: geo.isp.clone(),
                        org: geo.org.clone(),
                        asn: geo.asn.clone(),
                        reverse: geo.reverse.clone(),
                        proxy: geo.proxy,
                        hosting: geo.hosting,
                        confidence: if geo.status == "success" {
                            "dns-ip".to_string()
                        } else {
                            "dns-only".to_string()
                        },
                    };
                }

                return IpGeoResult {
                    host,
                    ip: Some(ip_addr.to_string()),
                    status: "fail".to_string(),
                    message: Some("IP geolocation lookup returned no record".to_string()),
                    city: None,
                    region: None,
                    country: None,
                    lat: None,
                    lng: None,
                    isp: None,
                    org: None,
                    asn: None,
                    reverse: None,
                    proxy: None,
                    hosting: None,
                    confidence: "dns-only".to_string(),
                };
            }

            IpGeoResult {
                host,
                ip: None,
                status: "fail".to_string(),
                message: Some("No public DNS A/AAAA record found".to_string()),
                city: None,
                region: None,
                country: None,
                lat: None,
                lng: None,
                isp: None,
                org: None,
                asn: None,
                reverse: None,
                proxy: None,
                hosting: None,
                confidence: "unresolved".to_string(),
            }
        })
        .collect())
}

fn sanitize_hosts(hosts: Vec<String>) -> Vec<String> {
    let mut seen = HashSet::new();
    hosts
        .into_iter()
        .map(|host| {
            host.trim()
                .trim_start_matches("www.")
                .trim_end_matches('.')
                .to_ascii_lowercase()
        })
        .filter(|host| {
            !host.is_empty()
                && host.len() <= 253
                && host
                    .chars()
                    .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '.')
                && seen.insert(host.clone())
        })
        .take(100)
        .collect()
}

fn resolve_public_ip(host: &str) -> Option<IpAddr> {
    (host, 80)
        .to_socket_addrs()
        .ok()?
        .map(|addr| addr.ip())
        .find(|ip| is_public_ip(ip))
}

fn is_public_ip(ip: &IpAddr) -> bool {
    match ip {
        IpAddr::V4(addr) => {
            !(addr.is_private()
                || addr.is_loopback()
                || addr.is_link_local()
                || addr.is_broadcast()
                || addr.is_documentation()
                || addr.is_multicast()
                || addr.octets()[0] == 0)
        }
        IpAddr::V6(addr) => {
            !(addr.is_loopback()
                || addr.is_unspecified()
                || addr.is_multicast()
                || addr.segments()[0] & 0xfe00 == 0xfc00
                || addr.segments()[0] & 0xffc0 == 0xfe80)
        }
    }
}

async fn lookup_ip_batch(ips: Vec<String>) -> Result<HashMap<String, IpApiResult>, String> {
    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(10))
        .user_agent("SEO-Intelligence/0.2")
        .build()
        .map_err(|err| format!("HTTP client setup failed: {err}"))?;

    let fields = "status,message,query,country,regionName,city,lat,lon,isp,org,as,reverse,proxy,hosting";
    let url = format!("http://ip-api.com/batch?fields={fields}");
    let response = client
        .post(url)
        .json(&ips)
        .send()
        .await
        .map_err(|err| format!("IP geolocation request failed: {err}"))?;

    if !response.status().is_success() {
        return Err(format!(
            "IP geolocation service returned HTTP {}",
            response.status()
        ));
    }

    let items = response
        .json::<Vec<IpApiResult>>()
        .await
        .map_err(|err| format!("IP geolocation response parse failed: {err}"))?;

    Ok(items
        .into_iter()
        .filter_map(|item| item.query.clone().map(|query| (query, item)))
        .collect())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_shell::init())
        .invoke_handler(tauri::generate_handler![resolve_ip_geolocation])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
