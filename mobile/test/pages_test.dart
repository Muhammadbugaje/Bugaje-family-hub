/// Opens every page with a made-up family. A page that overflows or throws fails. With --dart-define=LOOK=true pictures are left in build/look.
import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'dart:ui' as ui;
import 'package:bugaje/core/course.dart';
import 'package:bugaje/core/demo.dart';
import 'package:bugaje/core/store.dart';
import 'package:bugaje/core/words.dart';
import 'package:bugaje/pages/account.dart';
import 'package:bugaje/pages/door.dart';
import 'package:bugaje/pages/family.dart';
import 'package:bugaje/pages/houses.dart';
import 'package:bugaje/pages/keeper.dart';
import 'package:bugaje/pages/learn.dart';
import 'package:bugaje/pages/meet.dart';
import 'package:bugaje/pages/people.dart';
import 'package:bugaje/pages/photos.dart';
import 'package:bugaje/pages/related.dart';
import 'package:bugaje/pages/shell.dart';
import 'package:bugaje/pages/sounds.dart';
import 'package:bugaje/pages/story.dart';
import 'package:bugaje/pages/tree.dart';
import 'package:bugaje/ui/kit.dart' hide find;
import 'package:bugaje/ui/theme.dart';
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

const take = bool.fromEnvironment('LOOK'); final _key = GlobalKey();
ImageProvider _pic(String s) => ResizeImage(FileImage(File('../public$s')), width: 500);
/// Pictures are read before the page opens, because the clock of a test stands still while it runs.
Future<void> _ready() async { imageCache.maximumSizeBytes = 400 << 20; final l = {for (final x in store.of('photos')) '${x['path']}', for (final c in story) chapterPic(c), for (final p in store.ix.list) ?p.photo}; await Future.wait([for (final s in l) if (!imageCache.containsKey(_pic(s))) () { final c = Completer<void>(); _pic(s).resolve(ImageConfiguration.empty).addListener(ImageStreamListener((_, __) { if (!c.isCompleted) c.complete(); }, onError: (_, __) { if (!c.isCompleted) c.complete(); })); return c.future; }()]).timeout(const Duration(seconds: 20), onTimeout: () => []); }
Widget _shell(int k) { WidgetsBinding.instance.addPostFrameCallback((_) { if (k > 0) shellKey.currentState?.open(k); }); return Shell(key: shellKey); }
final pages = <String, Widget Function()>{
  'home': () => _shell(0), 'people': () => _shell(1), 'story': () => _shell(2), 'learn': () => _shell(3), 'more': () => _shell(4),
  'person': () => const PersonPage('h2-1'), 'mine': () => const PersonPage('h1-0'), 'magaji': () => const PersonPage('m'), 'house': () => const HousePage(2), 'houses': () => const Houses(), 'tree': () => const TreePage(at: 'h1-0'), 'related': () => const Related(b: 'h2-1'),
  'meet': () => const Meet(), 'hellos': () => const Meet(tab: 'hello'), 'photos': () => const Photos(), 'chapter': () => const ChapterPage(1), 'gatherings': () => const Gatherings(), 'work': () => const Work(), 'honours': () => const Honours(), 'voices': () => const Voices(), 'places': () => const Places(),
  'settle': () => const Settle(), 'members': () => const Members(), 'member': () => const MemberPage('x2'), 'sounds': () => const Sounds(), 'take': () => const Take(chapter: 0), 'account': () => const Account(), 'door': () => const Door(), 'join': () => const Join(), 'forgot': () => const Forgot(), 'waiting': () => const Waiting(), 'away': () => const Away(),
  'play': () => Play((id: 'x', name: 'x', hue: 1, mode: 'lesson', make: course().first.nodes.first.make), (_, __) async {}),
};
void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUpAll(() async {
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger.setMockMethodCallHandler(const MethodChannel('com.llfbandit.record/messages'), (_) async => null);
    SharedPreferences.setMockInitialValues({}); store.prefs = await SharedPreferences.getInstance(); await content.load(); pretend(store);
    for (final f in jsonDecode(await rootBundle.loadString('FontManifest.json')) as List) { final l = FontLoader(f['family']); for (final x in f['fonts']) { l.addFont(rootBundle.load(x['asset'])); } await l.load(); }
    standIn = (s) => _pic(s);
  });
  for (final (ha, dark, size, text) in [(false, false, const Size(390, 844), 1.0), (true, true, const Size(390, 844), 1.0), (true, false, const Size(320, 640), 1.5), (false, false, const Size(820, 1180), 1.0)]) {
    for (final e in pages.entries) {
      final name = '${e.key}-${ha ? 'ha' : 'en'}-${size.width.round()}';
      testWidgets(name, (w) async {
        w.view..physicalSize = size * 2..devicePixelRatio = 2..padding = const FakeViewPadding(top: 94, bottom: 68)..viewPadding = const FakeViewPadding(top: 94, bottom: 68); addTearDown(w.view.reset); store..ha = ha..dark = dark; if (take) await w.runAsync(_ready);
        await w.pumpWidget(RepaintBoundary(key: _key, child: Family(child: MaterialApp(debugShowCheckedModeBanner: false, navigatorKey: navKey, theme: themeOf(dark), builder: (c, x) => MediaQuery(data: MediaQuery.of(c).copyWith(textScaler: TextScaler.linear(text)), child: x!), home: e.value()))));
        await w.pump(const Duration(milliseconds: 50)); await w.pump(const Duration(seconds: 1)); await w.pump(const Duration(seconds: 1));
        if (take && size.width != 320) { await w.runAsync(() async { final b = _key.currentContext!.findRenderObject()! as RenderRepaintBoundary; final i = await b.toImage(pixelRatio: 1); final d = await i.toByteData(format: ui.ImageByteFormat.png); File('build/look/$name.png')..createSync(recursive: true)..writeAsBytesSync(d!.buffer.asUint8List()); }); }
        await w.pumpWidget(const SizedBox()); await w.pump(const Duration(seconds: 2));
      }, timeout: const Timeout(Duration(seconds: 40)));
    }
  }
  test('every lesson makes questions that can be answered', () {
    for (final ha in [false, true]) { store.ha = ha; var n = 0; for (final u in course()) { for (final x in u.nodes) { final l = x.make(); expect(l, isNotEmpty, reason: x.id); for (final e in l) { n++; expect(e.ask.trim(), isNotEmpty); if (e.kind == 'pick') { expect(e.ok, inInclusiveRange(0, e.opts.length - 1), reason: '${x.id} ${e.ask}'); expect(e.opts.map((o) => o.t).toSet().length, e.opts.length, reason: '${x.id} ${e.ask}'); } } } } expect(n, greaterThan(200)); }
  });
}
