/// Changing between light and dark spreads like ink from the place that was touched.
library;

import 'dart:math';
import 'dart:ui' as ui;
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import '../core/store.dart';

final inkKey = GlobalKey<InkState>();
class InkSpread extends StatefulWidget { final Widget child; InkSpread({required this.child}) : super(key: inkKey); @override State<InkSpread> createState() => InkState(); }
class InkState extends State<InkSpread> with SingleTickerProviderStateMixin {
  final _shot = GlobalKey(); late final _a = AnimationController(vsync: this, duration: const Duration(milliseconds: 900)); ui.Image? _old; Offset _at = Offset.zero;
  Future<void> spread(bool dark, Offset from) async {
    if (_a.isAnimating) return; if (MediaQuery.disableAnimationsOf(context)) { store.setDark(dark); return; }
    try { final b = _shot.currentContext!.findRenderObject() as RenderRepaintBoundary; final im = await b.toImage(pixelRatio: min(2, MediaQuery.devicePixelRatioOf(context))); setState(() { _old = im; _at = from; }); store.setDark(dark); await WidgetsBinding.instance.endOfFrame; await _a.forward(from: 0); } catch (_) { store.setDark(dark); }
    if (mounted) setState(() { _old?.dispose(); _old = null; });
  }
  @override void dispose() { _a.dispose(); super.dispose(); }
  @override Widget build(BuildContext context) => Stack(textDirection: TextDirection.ltr, children: [RepaintBoundary(key: _shot, child: widget.child), if (_old != null) Positioned.fill(child: AbsorbPointer(child: AnimatedBuilder(animation: _a, builder: (_, __) => ClipPath(clipper: _Drop(_at, Curves.easeInOutCubic.transform(_a.value)), child: RawImage(image: _old, fit: BoxFit.fill)))))]);
}
class _Drop extends CustomClipper<Path> {
  final Offset at; final double t; _Drop(this.at, this.t);
  @override Path getClip(Size z) {
    final far = [Offset.zero, Offset(z.width, 0), Offset(0, z.height), Offset(z.width, z.height)].map((c) => (c - at).distance).reduce(max) * 1.25 * t, wob = far * 0.11 * (1 - t * 0.7), p = Path();
    for (var i = 0; i <= 96; i++) { final a = i / 96 * 2 * pi, r = far + wob * (sin(a * 5 + t * 5) * 0.55 + sin(a * 9 - t * 7) * 0.3 + sin(a * 3 + 1.7) * 0.5), q = at + Offset(cos(a) * r, sin(a) * r); i == 0 ? p.moveTo(q.dx, q.dy) : p.lineTo(q.dx, q.dy); } p.close();
    for (var i = 0; i < 7; i++) { final a = i * 2.4 + 0.6, d = far * (1.13 + (i % 3) * 0.09); p.addOval(Rect.fromCircle(center: at + Offset(cos(a) * d, sin(a) * d), radius: far * 0.03 * (1 + i % 3))); }
    return Path()..fillType = PathFillType.evenOdd..addRect(Offset.zero & z)..addPath(p, Offset.zero);
  }
  @override bool shouldReclip(_Drop o) => o.t != t;
}
void inkTo(BuildContext from, bool dark) { final b = from.findRenderObject() as RenderBox?; final at = b?.localToGlobal(b.size.center(Offset.zero)) ?? Offset.zero; inkKey.currentState == null ? store.setDark(dark) : inkKey.currentState!.spread(dark, at); }
