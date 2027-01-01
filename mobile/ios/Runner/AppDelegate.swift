import Flutter
import UIKit

@main
@objc class AppDelegate: FlutterAppDelegate {
  override func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
    GeneratedPluginRegistrant.register(with: self)
    if let r = registrar(forPlugin: "BugajeLiquidGlass") { LiquidGlass.register(with: r) }
    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }
}
