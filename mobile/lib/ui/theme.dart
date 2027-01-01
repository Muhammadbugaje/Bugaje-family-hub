import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

/// The family's colours: indigo, gold, leaf and clay, as on the book's cover.
class Ink extends ThemeExtension<Ink> {
  final Color ground, ground2, solid, panel, text, text2, text3, hair, fill, fill2, accent, on, soft, mark, bad;
  final bool dark;
  const Ink({required this.ground, required this.ground2, required this.solid, required this.panel, required this.text, required this.text2, required this.text3, required this.hair, required this.fill, required this.fill2, required this.accent, required this.on, required this.soft, required this.mark, required this.bad, required this.dark});
  static const light = Ink(ground: Color(0xffe8ebf3), ground2: Color(0xffdfe4f0), solid: Color(0xffffffff), panel: Color(0xffffffff), text: Color(0xff11162c), text2: Color(0xff474d66), text3: Color(0xff61677f), hair: Color(0x1a11162c), fill: Color(0x0e11162c), fill2: Color(0x1c11162c), accent: Color(0xff1d3579), on: Colors.white, soft: Color(0x1a1d3579), mark: Color(0xff8a5c10), bad: Color(0xffb3261e), dark: false);
  static const night = Ink(ground: Color(0xff0a0e24), ground2: Color(0xff121737), solid: Color(0xff1a1f42), panel: Color(0xff171c3a), text: Color(0xfff4f5fb), text2: Color(0xffc3c7da), text3: Color(0xff9ba1ba), hair: Color(0x21ffffff), fill: Color(0x14ffffff), fill2: Color(0x26ffffff), accent: Color(0xffefc46a), on: Color(0xff1b1405), soft: Color(0x29efc46a), mark: Color(0xffefc46a), bad: Color(0xffff8a80), dark: true);
  @override Ink copyWith() => this;
  @override Ink lerp(ThemeExtension<Ink>? other, double t) => t < 0.5 ? this : other as Ink;
}
extension Inked on BuildContext { Ink get ink => Theme.of(this).extension<Ink>()!; }
const indigo = Color(0xff12183d), gold = Color(0xffc18a2c), leaf = Color(0xff0f6b45), clay = Color(0xffb4562a);
const hues = [Color(0xff1d3579), Color(0xff0f6b45), Color(0xffa8452a), Color(0xff6a3d8f), Color(0xff0d6a86), Color(0xff9a6a10), Color(0xff8a2f55), Color(0xff3d5a2a)];
const book = 'Gentium';
bool get apple => defaultTargetPlatform == TargetPlatform.iOS;
/// Apple's own letters on an iPhone; Onest elsewhere, as on the website.
String? get face => apple && !kIsWeb ? null : 'Onest';

ThemeData themeOf(bool dark) {
  final i = dark ? Ink.night : Ink.light;
  final base = ThemeData(useMaterial3: true, brightness: dark ? Brightness.dark : Brightness.light, fontFamily: face, colorScheme: ColorScheme.fromSeed(seedColor: indigo, brightness: dark ? Brightness.dark : Brightness.light, primary: i.accent, onPrimary: i.on, surface: i.solid, onSurface: i.text, error: i.bad));
  TextStyle s(double size, FontWeight w, double tight, [double h = 1.3]) => TextStyle(fontFamily: face, fontSize: size, fontWeight: w, letterSpacing: size * tight, height: h, color: i.text);
  return base.copyWith(
    extensions: [i], scaffoldBackgroundColor: i.ground, dividerTheme: DividerThemeData(color: i.hair, thickness: 0.6, space: 0.6), splashFactory: apple ? NoSplash.splashFactory : InkSparkle.splashFactory,
    textTheme: TextTheme(displaySmall: s(32, FontWeight.w700, -0.03, 1.1), headlineMedium: s(25, FontWeight.w700, -0.026, 1.15), titleLarge: s(20, FontWeight.w600, -0.02, 1.22), titleMedium: s(17, FontWeight.w600, -0.012), bodyLarge: s(17, FontWeight.w400, -0.008, 1.42), bodyMedium: s(16, FontWeight.w400, -0.006, 1.4), bodySmall: s(14, FontWeight.w400, 0, 1.35).copyWith(color: i.text2), labelLarge: s(16, FontWeight.w600, -0.01)),
    inputDecorationTheme: InputDecorationTheme(filled: true, fillColor: i.fill, contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 15), hintStyle: TextStyle(color: i.text3, fontWeight: FontWeight.w400), border: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide.none), focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: i.accent, width: 2))),
    pageTransitionsTheme: const PageTransitionsTheme(builders: {TargetPlatform.android: PredictiveBackPageTransitionsBuilder(), TargetPlatform.iOS: CupertinoPageTransitionsBuilder()}),
    appBarTheme: AppBarTheme(systemOverlayStyle: barsOf(dark)),
  );
}
SystemUiOverlayStyle barsOf(bool dark) => SystemUiOverlayStyle(statusBarColor: Colors.transparent, systemNavigationBarColor: Colors.transparent, systemNavigationBarContrastEnforced: false, statusBarIconBrightness: dark ? Brightness.light : Brightness.dark, statusBarBrightness: dark ? Brightness.dark : Brightness.light, systemNavigationBarIconBrightness: dark ? Brightness.light : Brightness.dark);
