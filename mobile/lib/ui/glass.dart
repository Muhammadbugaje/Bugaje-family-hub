/// Liquid Glass.
///  - iPhone on iOS 26 and later: Apple's own glass, drawn by the system (ios/Runner/LiquidGlass.swift).
///  - Android with the Impeller renderer: the lens in shaders/glass.frag, which bends what is behind it.
///  - Anything older: a quiet frosted pane, so words stay easy to read.
/// Glass is only for what floats: bars, buttons over pictures, and the player. Pages themselves are plain.
library;

import 'dart:ui' as ui;
import 'package:flutter/foundation.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter/physics.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'theme.dart';

class Liquid {
  static bool system = false; static ui.FragmentProgram? _lens; static bool get lens => _lens != null;
  static const _ch = MethodChannel('bugaje/glass');
  static Future<void> ready() async {
    if (kIsWeb) return;
    if (defaultTargetPlatform == TargetPlatform.iOS) { try { system = await _ch.invokeMethod<bool>('ready') ?? false; } catch (_) {} }
    if (!system && ui.ImageFilter.isShaderFilterSupported) { try { _lens = await ui.FragmentProgram.fromAsset('shaders/glass.frag'); } catch (e) { debugPrint('$e'); } }
  }
}

class Glass extends StatelessWidget {
  final Widget child; final double radius; final EdgeInsetsGeometry padding; final Color? tint; final bool clear;
  const Glass({super.key, required this.child, this.radius = 28, this.padding = EdgeInsets.zero, this.tint, this.clear = false});
  @override Widget build(BuildContext context) {
    final i = context.ink, shape = BorderRadius.circular(radius), plain = MediaQuery.highContrastOf(context), inner = Padding(padding: padding, child: child);
    if (plain) return DecoratedBox(decoration: BoxDecoration(color: i.solid, borderRadius: shape, border: Border.all(color: i.text2)), child: inner);
    if (Liquid.system) return Stack(children: [Positioned.fill(child: IgnorePointer(child: UiKitView(viewType: 'bugaje/glass', creationParams: {'radius': radius, 'dark': i.dark, 'clear': clear, 'tint': tint?.toARGB32()}, creationParamsCodec: const StandardMessageCodec()))), inner]);
    final wash = tint ?? (clear ? (const Color(0x33101533)) : (i.dark ? const Color(0x801c2248) : const Color(0x8cffffff)));
    final shadow = [BoxShadow(color: Color(i.dark ? 0x66000000 : 0x290e1230), blurRadius: 26, spreadRadius: -8, offset: const Offset(0, 12))];
    final pane = Liquid.lens ? _Lens(radius: radius, tint: wash, dark: i.dark || clear, scale: MediaQuery.devicePixelRatioOf(context), child: inner) : ClipRRect(borderRadius: shape, child: BackdropFilter(filter: ui.ImageFilter.blur(sigmaX: 20, sigmaY: 20), child: CustomPaint(foregroundPainter: _Rim(radius, i.dark || clear), child: ColoredBox(color: wash.withValues(alpha: clear ? 0.34 : 0.72), child: inner))));
    return CustomPaint(painter: _Under(radius, shadow), child: pane);
  }
}
/// A shadow that is not seen through the glass.
class _Under extends CustomPainter {
  final double r; final List<BoxShadow> s; _Under(this.r, this.s);
  @override void paint(Canvas c, Size z) { final pane = RRect.fromRectAndRadius(Offset.zero & z, Radius.circular(r)); c.save(); c.clipPath(Path()..fillType = PathFillType.evenOdd..addRect((Offset.zero & z).inflate(60))..addRRect(pane)); for (final x in s) { c.drawRRect(pane.shift(x.offset).inflate(x.spreadRadius), x.toPaint()); } c.restore(); }
  @override bool shouldRepaint(_Under o) => o.r != r || o.s.first.color != s.first.color;
}
class _Rim extends CustomPainter {
  final double r; final bool dark; _Rim(this.r, this.dark);
  @override void paint(Canvas c, Size z) { final a = dark ? 0.34 : 0.95; c.drawRRect(RRect.fromRectAndRadius((Offset.zero & z).deflate(0.5), Radius.circular(r)), Paint()..style = PaintingStyle.stroke..strokeWidth = 1..shader = ui.Gradient.linear(Offset.zero, Offset(z.width * 0.4, z.height), [Colors.white.withValues(alpha: a), Colors.white.withValues(alpha: a * 0.25), Colors.white.withValues(alpha: a * 0.6)], [0, 0.5, 1])); }
  @override bool shouldRepaint(_Rim o) => o.r != r || o.dark != dark;
}
class _Lens extends SingleChildRenderObjectWidget {
  final double radius, scale; final Color tint; final bool dark; const _Lens({required this.radius, required this.tint, required this.dark, required this.scale, super.child});
  @override RenderObject createRenderObject(BuildContext c) => _RenderLens(radius, tint, dark, scale);
  @override void updateRenderObject(BuildContext c, _RenderLens o) => o..radius = radius..tint = tint..dark = dark..scale = scale..markNeedsPaint();
}
class _RenderLens extends RenderProxyBox {
  double radius, scale; Color tint; bool dark; final ui.FragmentShader _s = Liquid._lens!.fragmentShader(); final _clip = LayerHandle<ClipRRectLayer>(); final _back = LayerHandle<BackdropFilterLayer>();
  _RenderLens(this.radius, this.tint, this.dark, this.scale);
  @override bool get alwaysNeedsCompositing => true;
  @override void dispose() { _clip.layer = null; _back.layer = null; _s.dispose(); super.dispose(); }
  @override void paint(PaintingContext context, Offset offset) {
    final o = localToGlobal(Offset.zero), k = scale, r = radius.clamp(0.0, size.shortestSide / 2), band = (size.shortestSide * 0.42).clamp(8.0, 26.0);
    final v = [0.0, 0.0, o.dx * k, o.dy * k, size.width * k, size.height * k, r * k, band * k, band * 1.5 * k, (size.shortestSide > 90 ? 11.0 : 7.0) * k, dark ? 1.0 : 0.0, tint.r, tint.g, tint.b, tint.a]; for (var i = 2; i < v.length; i++) { _s.setFloat(i, v[i]); }
    _clip.layer = context.pushClipRRect(true, offset, Offset.zero & size, RRect.fromRectAndRadius(Offset.zero & size, Radius.circular(r)), (c, at) { final l = _back.layer ??= BackdropFilterLayer(); l.filter = ui.ImageFilter.shader(_s); c.pushLayer(l, super.paint, at); }, oldLayer: _clip.layer);
  }
}

/// A round button of glass. On iOS 26 it is the system's own, which swells and glows under the finger.
class GlassButton extends StatelessWidget {
  final IconData icon; final String symbol, label; final VoidCallback onTap; final bool clear; final int badge; final double size;
  const GlassButton({super.key, required this.icon, required this.symbol, required this.label, required this.onTap, this.clear = false, this.badge = 0, this.size = 46});
  @override Widget build(BuildContext context) {
    final i = context.ink; final Widget b = Liquid.system
        ? SizedBox.square(dimension: size, child: Semantics(button: true, label: label, onTap: onTap, child: _Native('bugaje/button', {'symbol': symbol, 'dark': i.dark, 'clear': clear, 'label': label}, (_, __) => onTap())))
        : Tooltip(message: label, child: Press(onTap: onTap, child: Glass(radius: size / 2, clear: clear, child: SizedBox.square(dimension: size, child: Icon(icon, size: 23, color: clear ? Colors.white : i.text, semanticLabel: label)))));
    return badge > 0 ? Badge(label: Text('$badge', style: TextStyle(fontFamily: face, color: Colors.white, fontSize: 11.5, fontWeight: FontWeight.w700)), backgroundColor: clay, offset: const Offset(-2, 2), child: b) : b;
  }
}
class _Native extends StatefulWidget {
  final String type; final Map<String, Object?> params; final void Function(String, Object?) say; const _Native(this.type, this.params, this.say);
  @override State<_Native> createState() => _NativeState();
}
class _NativeState extends State<_Native> {
  MethodChannel? _c;
  @override void didUpdateWidget(_Native o) { super.didUpdateWidget(o); if (!mapEquals(Map.of(o.params)..remove('items'), Map.of(widget.params)..remove('items')) || '${o.params['items']}' != '${widget.params['items']}') _c?.invokeMethod('set', widget.params); }
  @override Widget build(BuildContext context) => UiKitView(viewType: widget.type, creationParams: widget.params, creationParamsCodec: const StandardMessageCodec(), gestureRecognizers: {Factory<OneSequenceGestureRecognizer>(EagerGestureRecognizer.new)}, onPlatformViewCreated: (id) => _c = MethodChannel('${widget.type}/$id')..setMethodCallHandler((m) async { if (mounted) widget.say(m.method, m.arguments); }));
}

typedef Tab1 = ({IconData icon, IconData on, String symbol, String name});
/// The bar at the bottom. The drop of glass under the chosen tab can be dragged along the bar.
class GlassTabs extends StatefulWidget {
  final List<Tab1> tabs; final int at; final ValueChanged<int> onTap; final int badge; const GlassTabs({super.key, required this.tabs, required this.at, required this.onTap, this.badge = 0});
  @override State<GlassTabs> createState() => _GlassTabsState();
}
class _GlassTabsState extends State<GlassTabs> with SingleTickerProviderStateMixin {
  late final _a = AnimationController.unbounded(vsync: this, value: widget.at.toDouble()); bool _held = false; int _felt = -1;
  void _to(num n, [double v = 0]) => MediaQuery.disableAnimationsOf(context) ? _a.value = n.toDouble() : _a.animateWith(SpringSimulation(const SpringDescription(mass: 1, stiffness: 420, damping: 30), _a.value, n.toDouble(), v));
  @override void didUpdateWidget(GlassTabs o) { super.didUpdateWidget(o); if (o.at != widget.at) _to(widget.at); }
  @override void dispose() { _a.dispose(); super.dispose(); }
  @override Widget build(BuildContext context) {
    final i = context.ink, n = widget.tabs.length;
    if (Liquid.system) return SizedBox(height: 64, child: _Native('bugaje/tabs', {'items': [for (final x in widget.tabs) {'symbol': x.symbol, 'name': x.name}], 'at': widget.at, 'badge': widget.badge, 'dark': i.dark, 'accent': i.accent.toARGB32()}, (m, v) { if (m == 'tap') widget.onTap(v as int); }));
    return Glass(radius: 33, child: SizedBox(height: 66, child: LayoutBuilder(builder: (context, box) {
      final w = (box.maxWidth - 10) / n; double at(double x) => ((x - 5) / w - 0.5).clamp(0.0, n - 1.0); void feel() { final k = _a.value.round(); if (k != _felt) { _felt = k; HapticFeedback.selectionClick(); } } void drop() { setState(() => _held = false); final k = _a.value.round().clamp(0, n - 1); _to(k); widget.onTap(k); }
      return GestureDetector(behavior: HitTestBehavior.opaque, onTapUp: (d) { final k = at(d.localPosition.dx).round(); HapticFeedback.selectionClick(); _to(k); widget.onTap(k); }, onHorizontalDragStart: (d) { _felt = widget.at; setState(() => _held = true); }, onHorizontalDragUpdate: (d) { _a.value = at(d.localPosition.dx); feel(); }, onHorizontalDragEnd: (_) => drop(), onHorizontalDragCancel: drop,
        child: AnimatedBuilder(animation: _a, builder: (context, _) { final v = _a.velocity.abs().clamp(0.0, 12.0) / 12, grow = _held ? 4.0 : 0.0; return Stack(children: [
          Positioned(left: 5 + w * _a.value - grow - v * 7, top: 5 - grow + v * 3, width: w + (grow + v * 7) * 2, height: 56 + (grow - v * 3) * 2, child: AnimatedContainer(duration: const Duration(milliseconds: 180), decoration: BoxDecoration(borderRadius: BorderRadius.circular(32), color: i.dark ? Color(_held ? 0x38ffffff : 0x24ffffff) : Color(_held ? 0x66ffffff : 0x1f11162c), border: Border.all(color: Colors.white.withValues(alpha: i.dark ? 0.16 : 0.55), width: 0.8)))),
          Positioned.fill(left: 5, right: 5, child: Row(children: [for (var k = 0; k < n; k++) Expanded(child: Semantics(button: true, selected: k == widget.at, label: widget.tabs[k].name, onTap: () => widget.onTap(k), child: ExcludeSemantics(child: () { final near = (1 - (_a.value - k).abs()).clamp(0.0, 1.0), c = Color.lerp(i.text2, i.accent, near)!; final icon = Icon(near > 0.5 ? widget.tabs[k].on : widget.tabs[k].icon, color: c, size: 24 + near * 1.5); return Column(mainAxisAlignment: MainAxisAlignment.center, children: [k == n - 1 && widget.badge > 0 ? Badge(label: Text('${widget.badge}', style: TextStyle(fontFamily: face, color: Colors.white, fontSize: 11.5, fontWeight: FontWeight.w700)), backgroundColor: clay, child: icon) : icon, const SizedBox(height: 3), Text(widget.tabs[k].name, maxLines: 1, overflow: TextOverflow.ellipsis, textScaler: MediaQuery.textScalerOf(context).clamp(maxScaleFactor: 1.15), style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.lerp(FontWeight.w500, FontWeight.w700, near), color: c, height: 1.1))]); }())))])),
        ]); }));
    })));
  }
}
/// Gives under the finger, and springs back.
class Press extends StatefulWidget {
  final Widget child; final VoidCallback? onTap; final double to; const Press({super.key, required this.child, this.onTap, this.to = 0.95});
  @override State<Press> createState() => _PressState();
}
class _PressState extends State<Press> { bool _d = false; void _set(bool d) { if (mounted && _d != d) setState(() => _d = d); }
  @override Widget build(BuildContext context) => Semantics(button: widget.onTap != null, child: GestureDetector(behavior: HitTestBehavior.opaque, onTapDown: widget.onTap == null ? null : (_) => _set(true), onTapUp: (_) => _set(false), onTapCancel: () => _set(false), onTap: widget.onTap, child: AnimatedScale(scale: _d && !MediaQuery.disableAnimationsOf(context) ? widget.to : 1, duration: Duration(milliseconds: _d ? 90 : 320), curve: _d ? Curves.easeOut : Curves.easeOutBack, child: widget.child))); }
