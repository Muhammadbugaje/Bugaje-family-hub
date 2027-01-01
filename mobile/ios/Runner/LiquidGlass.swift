import Flutter
import UIKit

/// Apple's own Liquid Glass, handed to Flutter as small system views. On anything before iOS 26 the app says "not here" and Flutter draws its own pane.
enum LiquidGlass {
  static func register(with registrar: FlutterPluginRegistrar) {
    let channel = FlutterMethodChannel(name: "bugaje/glass", binaryMessenger: registrar.messenger())
    channel.setMethodCallHandler { call, result in
      guard call.method == "ready" else { return result(FlutterMethodNotImplemented) }
      if #available(iOS 26.0, *) { result(!UIAccessibility.isReduceTransparencyEnabled) } else { result(false) }
    }
    for kind in Kind.allCases { registrar.register(Factory(kind, registrar.messenger()), withId: "bugaje/" + kind.rawValue) }
  }
  enum Kind: String, CaseIterable { case glass, button, tabs }

  final class Factory: NSObject, FlutterPlatformViewFactory {
    let kind: Kind; let messenger: FlutterBinaryMessenger
    init(_ kind: Kind, _ messenger: FlutterBinaryMessenger) { self.kind = kind; self.messenger = messenger }
    func createArgsCodec() -> FlutterMessageCodec & NSObjectProtocol { FlutterStandardMessageCodec.sharedInstance() }
    func create(withFrame frame: CGRect, viewIdentifier id: Int64, arguments args: Any?) -> FlutterPlatformView {
      let o = args as? [String: Any] ?? [:]
      if #available(iOS 26.0, *) {
        switch kind {
        case .glass: return Pane(frame, o)
        case .button: return Button(frame, o, FlutterMethodChannel(name: "bugaje/button/\(id)", binaryMessenger: messenger))
        case .tabs: return Tabs(frame, o, FlutterMethodChannel(name: "bugaje/tabs/\(id)", binaryMessenger: messenger))
        }
      }
      return Empty(frame)
    }
  }
  final class Empty: NSObject, FlutterPlatformView { let v: UIView; init(_ f: CGRect) { v = UIView(frame: f) }; func view() -> UIView { v } }

  static func colour(_ any: Any?) -> UIColor? {
    guard let n = (any as? NSNumber)?.uint32Value else { return nil }
    return UIColor(red: CGFloat((n >> 16) & 255) / 255, green: CGFloat((n >> 8) & 255) / 255, blue: CGFloat(n & 255) / 255, alpha: CGFloat((n >> 24) & 255) / 255)
  }
}

/// A pane behind Flutter's own words, such as the player.
@available(iOS 26.0, *)
private final class Pane: NSObject, FlutterPlatformView {
  let v: UIVisualEffectView
  init(_ frame: CGRect, _ o: [String: Any]) {
    let e = UIGlassEffect(style: (o["clear"] as? Bool ?? false) ? .clear : .regular)
    e.tintColor = LiquidGlass.colour(o["tint"])
    v = UIVisualEffectView(effect: e); v.frame = frame
    v.overrideUserInterfaceStyle = (o["dark"] as? Bool ?? false) ? .dark : .light
    v.cornerConfiguration = .corners(radius: .fixed((o["radius"] as? NSNumber)?.doubleValue ?? 28))
  }
  func view() -> UIView { v }
}

@available(iOS 26.0, *)
private final class Button: NSObject, FlutterPlatformView {
  let b = UIButton(type: .system); let channel: FlutterMethodChannel
  init(_ frame: CGRect, _ o: [String: Any], _ c: FlutterMethodChannel) {
    channel = c; super.init(); b.frame = frame; set(o)
    b.addAction(UIAction { [weak self] _ in self?.channel.invokeMethod("tap", arguments: nil) }, for: .touchUpInside)
    c.setMethodCallHandler { [weak self] call, result in if call.method == "set", let o = call.arguments as? [String: Any] { self?.set(o) }; result(nil) }
  }
  func set(_ o: [String: Any]) {
    var k: UIButton.Configuration = (o["clear"] as? Bool ?? false) ? .clearGlass() : .glass()
    k.image = UIImage(systemName: o["symbol"] as? String ?? "circle", withConfiguration: UIImage.SymbolConfiguration(pointSize: 17, weight: .medium)); k.cornerStyle = .capsule; k.baseForegroundColor = .label
    b.configuration = k; b.accessibilityLabel = o["label"] as? String; b.overrideUserInterfaceStyle = (o["dark"] as? Bool ?? false) || (o["clear"] as? Bool ?? false) ? .dark : .light
  }
  func view() -> UIView { b }
}

/// The system tab bar, with its moving drop of glass.
@available(iOS 26.0, *)
private final class Tabs: NSObject, FlutterPlatformView, UITabBarDelegate {
  let bar = UITabBar(); let channel: FlutterMethodChannel; var names = ""
  init(_ frame: CGRect, _ o: [String: Any], _ c: FlutterMethodChannel) {
    channel = c; super.init(); bar.frame = frame; bar.delegate = self; set(o)
    c.setMethodCallHandler { [weak self] call, result in if call.method == "set", let o = call.arguments as? [String: Any] { self?.set(o) }; result(nil) }
  }
  func set(_ o: [String: Any]) {
    let list = o["items"] as? [[String: Any]] ?? [], key = list.map { "\($0["name"] ?? "")" }.joined(separator: "|")
    if key != names { names = key; bar.items = list.enumerated().map { i, x in UITabBarItem(title: x["name"] as? String, image: UIImage(systemName: x["symbol"] as? String ?? "circle"), tag: i) } }
    let at = (o["at"] as? NSNumber)?.intValue ?? 0, n = (o["badge"] as? NSNumber)?.intValue ?? 0
    if let items = bar.items, at < items.count { bar.selectedItem = items[at]; items.last?.badgeValue = n > 0 ? "\(n)" : nil }
    bar.tintColor = LiquidGlass.colour(o["accent"]); bar.overrideUserInterfaceStyle = (o["dark"] as? Bool ?? false) ? .dark : .light
  }
  func tabBar(_ tabBar: UITabBar, didSelect item: UITabBarItem) { channel.invokeMethod("tap", arguments: item.tag) }
  func view() -> UIView { bar }
}
