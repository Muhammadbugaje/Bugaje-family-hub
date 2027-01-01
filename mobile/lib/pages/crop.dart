import 'dart:typed_data';
import 'dart:ui' as ui;
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import '../core/words.dart';
import '../ui/glass.dart';
import '../ui/kit.dart';

/// Move and pinch until the face sits well in the frame.
class Crop extends StatefulWidget { final Uint8List bytes; const Crop(this.bytes, {super.key}); @override State<Crop> createState() => _CropState(); }
class _CropState extends State<Crop> {
  final _k = GlobalKey(); int _turn = 0; bool _busy = false; ui.Image? _im;
  @override void initState() { super.initState(); decodeImageFromList(widget.bytes).then((x) { if (mounted) setState(() => _im = x); }); }
  @override Widget build(BuildContext context) {
    final pad = MediaQuery.viewPaddingOf(context), z = MediaQuery.sizeOf(context), side = (z.width - 32).clamp(0.0, z.height * 0.62);
    return Scaffold(backgroundColor: const Color(0xff070a1b), body: Padding(padding: EdgeInsets.fromLTRB(16, pad.top + 8, 16, pad.bottom + 16), child: Column(children: [Row(children: [GlassButton(icon: Icons.close_rounded, symbol: 'xmark', label: t('Close', 'Rufe'), clear: true, onTap: () => Navigator.pop(context)), const Spacer(), GlassButton(icon: Icons.rotate_right_rounded, symbol: 'rotate.right', label: t('Turn', 'Juya'), clear: true, onTap: () => setState(() => _turn++))]), const Spacer(),
      if (_im != null) ClipRRect(borderRadius: BorderRadius.circular(30), child: RepaintBoundary(key: _k, child: SizedBox.square(dimension: side, child: ColoredBox(color: Colors.black, child: InteractiveViewer(key: ValueKey(_turn), constrained: false, minScale: 1, maxScale: 6, child: () { final odd = _turn.isOdd, w = odd ? _im!.height : _im!.width, h = odd ? _im!.width : _im!.height, k = side / (w < h ? w : h); return SizedBox(width: w * k, height: h * k, child: RotatedBox(quarterTurns: _turn % 4, child: RawImage(image: _im, fit: BoxFit.fill))); }()))))),
      const SizedBox(height: 18), Text(t('Move it with one finger, size it with two', 'Motsa da yatsa ɗaya, ƙara girma da biyu'), style: const TextStyle(color: Colors.white70, fontSize: 15)), const Spacer(), Btn(t('Use this picture', 'Yi amfani da wannan hoto'), kind: Kind.white, wide: true, busy: _busy, onTap: _im == null ? null : () async { setState(() => _busy = true); final b = _k.currentContext!.findRenderObject() as RenderRepaintBoundary, im = await b.toImage(pixelRatio: 1200 / side), d = await im.toByteData(format: ui.ImageByteFormat.png); if (context.mounted) Navigator.pop(context, d!.buffer.asUint8List()); })])));
  }
}
