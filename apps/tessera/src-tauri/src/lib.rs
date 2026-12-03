//! TesseraUI 的 Tauri 窗口、系统信息与界面偏好（见 preferences.rs）。

mod preferences;
mod appearance;

use preferences::Preferences;
use serde::Serialize;
use tauri::{AppHandle, Manager, Runtime};

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct AppInfo {
    name: String,
    version: String,
    os: &'static str,
    arch: &'static str,
    family: &'static str,
    tauri: &'static str,
}

/// Apple WebView 通过宿主补上网页无法读取的系统辅助功能。
#[tauri::command]
async fn system_appearance<R: Runtime>(app: AppHandle<R>) -> Result<appearance::SystemAppearance, String> {
    appearance::read(&app).await
}

/// 应用名称、版本与运行平台，显示在“关于”页。
#[tauri::command]
fn app_info<R: Runtime>(app: AppHandle<R>) -> AppInfo {
    let package = app.package_info();
    AppInfo {
        name: package.name.clone(),
        version: package.version.to_string(),
        os: std::env::consts::OS,
        arch: std::env::consts::ARCH,
        family: std::env::consts::FAMILY,
        tauri: tauri::VERSION,
    }
}

fn preferences_path<R: Runtime>(app: &AppHandle<R>) -> Result<std::path::PathBuf, String> {
    app.path().app_config_dir().map(|dir| dir.join(preferences::FILE)).map_err(|error| error.to_string())
}

/// 读取保存的界面偏好；没有保存过时返回默认值。
#[tauri::command]
fn load_preferences<R: Runtime>(app: AppHandle<R>) -> Result<Preferences, String> {
    Ok(preferences::read(&preferences_path(&app)?))
}

/// 保存界面偏好，返回实际保存的值（不认识的取值换回默认值）。
#[tauri::command]
fn save_preferences<R: Runtime>(app: AppHandle<R>, preferences: Preferences) -> Result<Preferences, String> {
    preferences::write(&preferences_path(&app)?, &preferences).map_err(|error| error.to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app = tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![app_info, load_preferences, save_preferences, system_appearance])
        .build(tauri::generate_context!())
        .expect("TesseraUI 应用启动失败");
    let mut observers: Option<appearance::Observers> = None;
    app.run(move |app, event| match event {
        // Ready 在原生事件循环的主线程运行，且此时 UIKit/AppKit 已初始化。
        tauri::RunEvent::Ready => observers = Some(appearance::observe(app)),
        // Tauri run() 直接退出进程，不会自动执行栈上的 Drop；这里显式解除监听。
        tauri::RunEvent::Exit => drop(observers.take()),
        _ => {}
    });
}
