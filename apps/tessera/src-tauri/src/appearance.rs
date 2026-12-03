//! Apple WebView 无法可靠读取的系统无障碍偏好。
//!
//! 查询和通知都在主线程读取 AppKit/UIKit；前端先监听事件，再请求初始快照。
//! 这里只报告系统状态，不改写用户保存的风格、外观或材质。

use serde::Serialize;
use tauri::{AppHandle, Runtime};

#[cfg(any(target_os = "macos", target_os = "ios"))]
const CHANGED: &str = "system-appearance-changed";

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SystemAppearance {
    reduce_transparency: bool,
    dynamic_type: bool,
}

/// 命令可能在异步工作线程执行，不能直接在其中访问 UIKit。
pub async fn read<R: Runtime>(app: &AppHandle<R>) -> Result<SystemAppearance, String> {
    #[cfg(any(target_os = "macos", target_os = "ios"))]
    {
        let (sender, mut receiver) = tauri::async_runtime::channel(1);
        app.run_on_main_thread(move || {
            // 容量为 1 的通道只发送一次；页面关闭后丢弃结果即可。
            let _ = sender.try_send(apple::snapshot());
        })
        .map_err(|error| error.to_string())?;
        receiver.recv().await.ok_or_else(|| "系统外观查询已取消".into())
    }
    #[cfg(not(any(target_os = "macos", target_os = "ios")))]
    {
        let _ = app;
        Ok(SystemAppearance { reduce_transparency: false, dynamic_type: false })
    }
}

#[cfg(any(target_os = "macos", target_os = "ios"))]
pub use apple::{observe, Observers};

// 其它平台继续使用浏览器的媒体查询，不安装 Apple 通知。
#[cfg(not(any(target_os = "macos", target_os = "ios")))]
pub struct Observers;

#[cfg(not(any(target_os = "macos", target_os = "ios")))]
pub fn observe<R: Runtime>(_app: &AppHandle<R>) -> Observers { Observers }

#[cfg(any(target_os = "macos", target_os = "ios"))]
mod apple {
    use super::{SystemAppearance, CHANGED};
    use block2::RcBlock;
    use objc2::{rc::Retained, runtime::{AnyObject, NSObjectProtocol, ProtocolObject}, MainThreadMarker};
    use objc2_foundation::{NSNotification, NSNotificationCenter, NSNotificationName, NSOperationQueue};
    use std::ptr::NonNull;
    use tauri::{AppHandle, Emitter, Runtime};

    pub(super) fn snapshot() -> SystemAppearance {
        // 命令通过 run_on_main_thread 调用；通知使用 NSOperationQueue.mainQueue。
        let _main = MainThreadMarker::new().expect("系统外观必须在主线程读取");
        #[cfg(target_os = "macos")]
        let reduce_transparency = objc2_app_kit::NSWorkspace::sharedWorkspace()
            .accessibilityDisplayShouldReduceTransparency();
        #[cfg(target_os = "ios")]
        let reduce_transparency = objc2_ui_kit::UIAccessibilityIsReduceTransparencyEnabled();
        SystemAppearance { reduce_transparency, dynamic_type: cfg!(target_os = "ios") }
    }

    struct Observer {
        center: Retained<NSNotificationCenter>,
        token: Retained<ProtocolObject<dyn NSObjectProtocol>>,
    }

    impl Observer {
        fn new<R: Runtime>(
            center: Retained<NSNotificationCenter>,
            name: &NSNotificationName,
            app: &AppHandle<R>,
        ) -> Self {
            let handle = app.clone();
            let block = RcBlock::new(move |_: NonNull<NSNotification>| {
                // Tauri 的 AppHandle 可跨线程；所有原生读取由主队列串行执行。
                let _ = handle.emit(CHANGED, snapshot());
            });
            // SAFETY: nil object 接受该名称的所有通知；回调只捕获可发送的 AppHandle，
            // 指定主队列以满足 UIKit 的线程要求。通知中心复制并保留 block。
            let token = unsafe {
                center.addObserverForName_object_queue_usingBlock(
                    Some(name), None, Some(&NSOperationQueue::mainQueue()), &block,
                )
            };
            Self { center, token }
        }
    }

    impl Drop for Observer {
        fn drop(&mut self) {
            let token: &AnyObject = self.token.as_ref();
            // SAFETY: token 是同一通知中心返回的仍然存活的观察者。
            unsafe { self.center.removeObserver(token) };
        }
    }

    /// 由 Tauri 主事件循环持有；不把 Objective-C 对象标成 Send/Sync。
    pub struct Observers {
        _tokens: Vec<Observer>,
        _main_thread: MainThreadMarker,
    }

    pub fn observe<R: Runtime>(app: &AppHandle<R>) -> Observers {
        let main = MainThreadMarker::new().expect("系统外观监听必须在主线程安装");
        let mut tokens = Vec::new();
        let center = NSNotificationCenter::defaultCenter();
        #[cfg(target_os = "macos")]
        {
            use objc2_app_kit::{
                NSApplicationDidBecomeActiveNotification, NSWorkspace,
                NSWorkspaceAccessibilityDisplayOptionsDidChangeNotification,
            };
            // macOS 的无障碍显示通知只发到 NSWorkspace 自己的通知中心。
            // SAFETY: 这些系统通知常量在支持的最低系统版本之前已可用。
            tokens.push(Observer::new(
                NSWorkspace::sharedWorkspace().notificationCenter(),
                unsafe { NSWorkspaceAccessibilityDisplayOptionsDidChangeNotification }, app,
            ));
            tokens.push(Observer::new(center,
                unsafe { NSApplicationDidBecomeActiveNotification }, app,
            ));
        }
        #[cfg(target_os = "ios")]
        {
            use objc2_ui_kit::{
                UIAccessibilityReduceTransparencyStatusDidChangeNotification,
                UIApplicationDidBecomeActiveNotification, UIContentSizeCategoryDidChangeNotification,
            };
            // 降低透明度、动态字号与从设置返回应用都通过同一个事件重新同步。
            // SAFETY: UIKit 导出的通知名在 iOS 16.4 最低支持版本中均可用。
            for name in unsafe { [
                UIAccessibilityReduceTransparencyStatusDidChangeNotification,
                UIContentSizeCategoryDidChangeNotification,
                UIApplicationDidBecomeActiveNotification,
            ] } {
                tokens.push(Observer::new(center.clone(), name, app));
            }
        }
        // Ready 之前 WebView 可能已发起初始查询；注册完再发送快照，补上注册窗口内的变化。
        // 若页面尚未监听，前端注册事件后的首次查询仍会读取当前状态。
        let _ = app.emit(CHANGED, snapshot());
        Observers { _tokens: tokens, _main_thread: main }
    }
}
