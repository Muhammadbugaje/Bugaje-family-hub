/// Everything the app says: both languages, the word lists, and the story it starts with.
library;

import 'dart:convert';
import 'package:flutter/services.dart';
import 'family.dart' show Rec;
import 'store.dart';

const site = 'https://bugaje-family-hub.muhammad-iliyasu2348.workers.dev';

/// Says it in the language the person chose. Words the admin has changed on the website are changed here too.
String t(String en, String ha) { final i = store.ha ? 1 : 0, own = store.design['texts']; if (own is Map && own[en] is List) { final x = '${(own[en] as List).elementAtOrNull(i) ?? ''}'; if (x.isNotEmpty) return x; } return i == 1 ? ha : en; }

class Item { final String id, en, ha; final String? g; const Item(this.id, this.en, this.ha, [this.g]); String get say => store.ha ? ha : en; }
class Chapter {
  final String id, part, en, ha, photo; final List<({String en, String ha})> p;
  Chapter.of(Rec r) : id = r['id'], part = r['part'] ?? '', en = r['en'] ?? '', ha = r['ha'] ?? '', photo = r['photo'] ?? '', p = [for (final x in r['p'] as List) (en: '${x['en'] ?? ''}', ha: '${x['ha'] ?? ''}')];
  String get name => store.ha ? ha : en;
  String words(bool hausa) => p.map((x) => (hausa ? x.ha : x.en).trim()).join('\n');
}

class Content {
  late final List<Chapter> story; late final List<Rec> parts, line, magajis;
  late final Map<String, List<Item>> lists;
  late final List<String> towns, states, schools;
  Future<void> load() async {
    Future<dynamic> get(String n) async => jsonDecode(await rootBundle.loadString('assets/data/$n.json'));
    final x = await Future.wait([get('story'), get('parts'), get('lists'), get('catalog')]);
    story = [for (final c in x[0]) Chapter.of(c)]; parts = (x[1] as List).cast<Rec>(); line = (x[2]['line'] as List).cast<Rec>(); magajis = (x[2]['magajis'] as List).cast<Rec>();
    final Map c = x[3]; lists = {for (final k in c.keys) if ((c[k] as List).isNotEmpty && c[k][0] is Map) '$k': [for (final i in c[k]) Item(i['id'], i['en'], i['ha'], i['g'])]};
    List<String> plainList(String k) => (c[k] as List? ?? const []).map((e) => '$e').toList();
    towns = plainList('TOWNS'); states = plainList('STATES'); schools = plainList('SCHOOLS');
  }
}
final content = Content();
List<Item> words(String list) => content.lists[list] ?? const [];
Item named(String list, String v) { final l = v.toLowerCase(); for (final x in words(list)) { if (x.id == v || x.id == l || x.en.toLowerCase() == l || x.ha.toLowerCase() == l) return x; } return Item(v, v, v); }
String word(String list, String v) => named(list, v).say;

List<Chapter> get story { final s = store.design['story']; if (s is! List) return content.story; if (!identical(s, _from)) { _from = s; _story = [for (final c in s) Chapter.of(Rec.from(c))]; } return _story!; }
Object? _from; List<Chapter>? _story;
List<Rec> _list(String k, List<Rec> own) { final l = k == 'parts' ? store.design['parts'] : (store.design['lists'] is Map ? store.design['lists'][k] : null); return l is List ? l.map((e) => Rec.from(e)).toList() : own; }
List<Rec> get parts => _list('parts', content.parts);
List<Rec> get timeline => _list('line', content.line);
List<Rec> get magajis => _list('magajis', content.magajis);
/// One of the site's own pictures, or the one the admin has put in its place.
String pic(String path) { final own = store.design['pics']; final x = own is Map && own[path] is String && (own[path] as String).isNotEmpty ? own[path] as String : path; return x.startsWith('/') ? '$site$x' : x; }

const _monthsEn = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const _monthsHa = ['Janairu', 'Faburairu', 'Maris', 'Afirilu', 'Mayu', 'Yuni', 'Yuli', 'Agusta', 'Satumba', 'Oktoba', 'Nuwamba', 'Disamba'];
String day(String? iso, {bool year = true}) { final d = DateTime.tryParse(iso ?? ''); return d == null ? '' : '${d.toLocal().day} ${(store.ha ? _monthsHa : _monthsEn)[d.toLocal().month - 1]}${year ? ' ${d.toLocal().year}' : ''}'; }
String clock(Duration d) => '${d.inMinutes}:${(d.inSeconds % 60).toString().padLeft(2, '0')}';
String iso(DateTime d) => '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';
