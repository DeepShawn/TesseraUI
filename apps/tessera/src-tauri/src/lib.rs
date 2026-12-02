//! TesseraUI 的 Tauri 窗口、系统信息与界面偏好（见 preferences.rs）。

mod preferences;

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

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct SystemAppearance {
    reduce_transparency: bool,
    dynamic_type: bool,
}

#[cfg(target_os = "macos")]
fn reduce_transparency() -> bool {
    objc2_app_kit::NSWorkspace::sharedWorkspace().accessibilityDisplayShouldReduceTransparency()
}

#[cfg(target_os = "ios")]
fn reduce_transparency() -> bool {
    objc2_ui_kit::UIAccessibilityIsReduceTransparencyEnabled()
}

#[cfg(not(any(target_os = "macos", target_os = "ios")))]
fn reduce_transparency() -> bool { false }

/// Apple WebView 通过宿主补上网页无法读取的系统辅助功能。
#[tauri::command]
fn system_appearance() -> SystemAppearance {
    SystemAppearance {
        reduce_transparency: reduce_transparency(),
        dynamic_type: cfg!(target_os = "ios"),
    }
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
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![app_info, load_preferences, save_preferences, system_appearance])
        .run(tauri::generate_context!())
        .expect("TesseraUI 应用启动失败");
}
