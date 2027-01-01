/// What the app knows, and everything it may change. The rules that matter are inside the database; the ones here only decide what to show.
/// Family records are kept in memory and never written to the phone, because phones are shared.
library;

import 'dart:async';
import 'dart:convert';
import 'package:flutter/widgets.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'demo.dart';
import 'family.dart';

const _url = 'https://tduiatuxqnccklxorzxe.supabase.co', _key = 'sb_publishable_AQKvboNEmX1Ah7SdMmX-xQ_zXiu96Dg'; // both are public by design
/// A made-up family for trying the look of things: flutter run --dart-define=DEMO=true
const demo = bool.fromEnvironment('DEMO');
SupabaseClient get db => Supabase.instance.client;
const sessionKey = 'sb-tduiatuxqnccklxorzxe-auth-token';

/// The sign-in is kept in the phone's own locked store.
class _Locked extends LocalStorage {
  static const _s = FlutterSecureStorage(aOptions: AndroidOptions(encryptedSharedPreferences: true), iOptions: IOSOptions(accessibility: KeychainAccessibility.first_unlock_this_device));
  @override Future<void> initialize() async {}
  Future<String?> _read() async { try { return await _s.read(key: sessionKey); } catch (_) { await _s.deleteAll(); return null; } }
  @override Future<bool> hasAccessToken() async => (await _read()) != null;
  @override Future<String?> accessToken() => _read();
  @override Future<void> removePersistedSession() => _s.delete(key: sessionKey);
  @override Future<void> persistSession(String persistSessionString) => _s.write(key: sessionKey, value: persistSessionString);
}

enum Access { loading, out, pending, home, offline }
const _tables = {'marriages': 'ord', 'studies': 'year_from', 'jobs': 'year_from', 'photos': 'ord', 'knows': 'at', 'posts': 'at', 'lessons': 'ord', 'learners': 'xp', 'people': 'id', 'wives': 'ord', 'questions': 'ord', 'changes': 'at', 'gatherings': 'date', 'rsvps': 'gathering', 'notices': 'at', 'honours': 'at', 'voices': 'at', 'sounds': 'at', 'contacts': 'person'};
const _newestFirst = {'posts', 'learners', 'changes', 'notices', 'honours', 'voices', 'sounds'};

class Store extends ChangeNotifier {
  late SharedPreferences prefs;
  // what this phone remembers
  bool ha = false; bool? dark; double rate = 1; Map<String, String> voice = {'en': 'alan', 'ha': 'garba'}; ({int ch, int para})? heard; bool quiet = false;
  Map<String, dynamic> design = const {}; List<Rec> readings = const []; Rec? numbers;
  // who is here
  Access access = Access.loading; String? uid, email, name, role, me; bool meOk = false; int? house; List<String> mayList = const []; bool ready = false;
  // the family
  Map<String, List<Rec>> rows = {}; List<Rec> members = const [], links = const [];
  Index ix = Index(const []); Map<String, List<Marriage>> wed = {}; Map<String, List<Rec>> studies = {}, jobs = {};
  RealtimeChannel? _live; StreamSubscription? _auth;

  List<Rec> of(String table) => rows[table] ?? const [];
  Person? get self => ix[me];
  bool get admin => role == 'admin';
  bool get lead => role == 'lead';
  bool get write => role != null;
  bool get approve => admin || lead;
  bool may(String w) => admin || (role != null && mayList.contains(w));
  /// The same rule the database keeps: super admin, that house's lead, the person, or the parent of someone under eighteen.
  bool edits(Person p) => admin || (lead && p.house == house) || (role != null && meOk && me != null && p.gen > 0 && (p.id == me || (p.parent == me && !grown(p))));
  bool reach(Person p) => grown(p) && p.died == null && p.diedOn == null && p.share && ((p.phone ?? '').isNotEmpty || (p.email ?? '').isNotEmpty);
  int get waiting => of('questions').where((q) => q['answer'] == null).length + (approve ? of('changes').where((c) => c['status'] == 'waiting' && (admin || c['by_user'] != uid)).length : 0);
  void touch() => notifyListeners();

  Future<void> start() async {
    prefs = await SharedPreferences.getInstance();
    ha = prefs.getBool('ha') ?? WidgetsBinding.instance.platformDispatcher.locale.languageCode == 'ha'; dark = prefs.getBool('dark'); rate = prefs.getDouble('rate') ?? 1; quiet = prefs.getBool('quiet') ?? false;
    voice = {'en': prefs.getString('voice.en') ?? 'alan', 'ha': prefs.getString('voice.ha') ?? 'garba'}; final h = prefs.getString('heard')?.split(':'); if (h?.length == 2) heard = (ch: int.parse(h![0]), para: int.parse(h[1]));
    try { design = jsonDecode(prefs.getString('design') ?? '{}'); } catch (_) {}
    if (demo) { pretend(this); return; }
    await Supabase.initialize(url: _url, anonKey: _key, authOptions: FlutterAuthClientOptions(localStorage: _Locked()));
    _auth = db.auth.onAuthStateChange.listen((e) { if (e.event == AuthChangeEvent.signedOut) _forget(Access.out); }, onError: (_) {});
    unawaited(loadPublic()); await enter();
  }
  void setLang(bool hausa) { ha = hausa; prefs.setBool('ha', hausa); touch(); }
  void setDark(bool? d) { dark = d; d == null ? prefs.remove('dark') : prefs.setBool('dark', d); touch(); }
  void setRate(double r) { rate = r; prefs.setDouble('rate', r); touch(); }
  void setVoice(String v) { final l = ha ? 'ha' : 'en'; voice = {...voice, l: v}; prefs.setString('voice.$l', v); touch(); }
  void setQuiet(bool q) { quiet = q; prefs.setBool('quiet', q); touch(); }
  void setHeard(int ch, int para) { heard = (ch: ch, para: para); prefs.setString('heard', '$ch:$para'); }

  Future<void> loadPublic() async {
    Future<dynamic> soft(Future<dynamic> f) => f.then<dynamic>((x) => x).catchError((_) => null);
    final x = await Future.wait([soft(db.from('site_design').select('design').eq('id', 1).maybeSingle()), soft(db.rpc('public_voices')), soft(db.rpc('public_family'))]);
    if (x[0] is Map) { final d = Rec.from(x[0]['design'] ?? {}); design = {for (final k in ['texts', 'pics', 'lists', 'story', 'parts']) if (d[k] != null) k: d[k]}; unawaited(prefs.setString('design', jsonEncode(design))); }
    if (x[1] is List) readings = (x[1] as List).cast<Rec>(); if (x[2] is Map) numbers = Rec.from(x[2]); touch();
  }
  void _forget(Access a) { _live?.unsubscribe(); _live = null; uid = email = name = role = me = null; meOk = false; house = null; mayList = const []; ready = false; rows = {}; members = const []; links = const []; ix = Index(const []); wed = {}; studies = {}; jobs = {}; access = a; touch(); }
  Future<void> enter() async {
    final u = db.auth.currentUser; if (u == null) { _forget(Access.out); return; }
    try {
      final m = await db.from('members').select().eq('user_id', u.id).maybeSingle();
      if (m == null) { await db.auth.signOut(scope: SignOutScope.local); return; }
      uid = u.id; email = u.email; name = m['name']; me = m['person_id']; meOk = m['person_ok'] == true; mayList = Person.ofList(m['may']); house = m['house']; final r = m['role']; role = r == 'pending' ? null : r; access = r == 'pending' ? Access.pending : Access.home; touch();
      if (access == Access.home) { await loadFamily(); _listen(); }
    } on AuthException { _forget(Access.out); } catch (e) { debugPrint('$e'); if (!ready) { access = Access.offline; touch(); } }
  }
  /// The database hands over at most a thousand rows at a time.
  Future<List<Rec>> _all(String table, String order) async { final out = <Rec>[]; for (var i = 0; ; i += 1000) { final d = await db.from(table).select().order(order, ascending: true).range(i, i + 999); out.addAll(d); if (d.length < 1000) return _newestFirst.contains(table) ? out.reversed.toList() : out; } }
  Future<void> loadFamily() async {
    try {
      final names = _tables.keys.toList();
      final x = await Future.wait([...names.map((n) => _all(n, _tables[n]!)), admin ? _all('members', 'created_at') : Future.value(<Rec>[]), db.rpc('family_accounts').then((v) => (v as List).cast<Rec>()).catchError((_) => <Rec>[])]);
      rows = {for (var i = 0; i < names.length; i++) names[i]: x[i]}; members = x[names.length]; links = x[names.length + 1]; ready = true; access = Access.home; _index(); touch();
    } catch (e) { debugPrint('$e'); if (!ready) { access = Access.offline; touch(); } }
  }
  void fill(Map<String, List<Rec>> r) { rows = r; ready = true; _index(); touch(); }
  Map<String, List<T>> _under<T>(Iterable<T> l, String Function(T) k) { final m = <String, List<T>>{}; for (final x in l) { (m[k(x)] ??= []).add(x); } return m; }
  void _index() {
    final marry = of('marriages').map(Marriage.of).toList(), call = {for (final c in of('contacts')) c['person']: c};
    ix = Index.named([for (final r in of('people')) Person.of(r.containsKey('photo') && r['id'] == 'm' && r['photo'] == null ? {...r, 'photo': '/img/magaji.webp'} : r)], marry);
    for (final p in ix.list) { final c = call[p.id]; if (c != null) { p.phone = c['phone']; p.email = c['email']; p.share = c['share'] == true; } }
    wed = _under(marry, (m) => m.person); studies = _under(of('studies'), (r) => r['person']); jobs = _under(of('jobs'), (r) => r['person']);
  }
  Future<void> again(String table) async { try { rows = {...rows, table: await _all(table, _tables[table]!)}; if (const {'people', 'marriages', 'studies', 'jobs', 'contacts'}.contains(table)) _index(); touch(); } catch (_) {} }
  /// Points, hellos and notices from others appear without reloading.
  void _listen() { if (_live != null) return; var c = db.channel('family-app'); for (final n in ['learners', 'knows', 'notices']) { c = c.onPostgresChanges(event: PostgresChangeEvent.all, schema: 'public', table: n, callback: (_) => unawaited(again(n))); } _live = c..subscribe(); }

  // ---- the door
  Future<String?> signIn(String mail, String pw) async { try { await db.auth.signInWithPassword(email: mail.trim(), password: pw); await enter(); return null; } on AuthException catch (e) { return e.statusCode == '400' ? 'wrong' : e.statusCode == '429' ? 'many' : 'offline'; } catch (_) { return 'offline'; } }
  Future<Map<String, dynamic>> accounts(Map<String, dynamic> body) async { final s = db.auth.currentSession; try { final r = await http.post(Uri.parse('$_url/functions/v1/accounts'), headers: {'Content-Type': 'application/json', 'apikey': _key, if (s != null) 'Authorization': 'Bearer ${s.accessToken}'}, body: jsonEncode(body)).timeout(const Duration(seconds: 30)); return jsonDecode(r.body); } catch (_) { return {'error': 'offline'}; } }
  Future<void> signOut() async { if (!demo) { try { await db.auth.signOut(scope: SignOutScope.local); } catch (_) {} } _forget(Access.out); }

  // ---- changing things. Each answers true only when the database has agreed.
  Future<bool> _try(Future<void> Function() f) async { if (demo) return false; try { await f(); return true; } catch (e) { debugPrint('$e'); return false; } }
  void note(String en, String hausa) { if (!demo) unawaited(db.from('activity').insert({'en': en, 'ha': hausa}).catchError((_) {})); }
  Future<Rec?> put(String table, Rec row) async {
    if (demo) return null; final v = {...row}, id = v.remove('id');
    try { final d = await (id == null ? db.from(table).insert(v) : db.from(table).update(v).eq('id', id)).select().maybeSingle(); if (d == null) return null; final l = of(table); rows = {...rows, table: id != null ? [for (final x in l) x['id'] == id ? d : x] : _newestFirst.contains(table) ? [d, ...l] : [...l, d]}; if (const {'marriages', 'studies', 'jobs'}.contains(table)) _index(); touch(); return d; } catch (e) { debugPrint('$e'); return null; }
  }
  Future<bool> drop(String table, String id) async { if (demo) return false; try { final d = await db.from(table).delete().eq('id', id).select('id'); if (d.isEmpty) return false; rows = {...rows, table: of(table).where((x) => x['id'] != id).toList()}; if (const {'marriages', 'studies', 'jobs'}.contains(table)) _index(); touch(); return true; } catch (e) { debugPrint('$e'); return false; } }
  Future<bool> savePerson(String id, Rec patch) => _try(() async { await db.rpc('save_person', params: {'pid': id, 'patch': patch}); await Future.wait([again('people'), again('contacts')]); });
  Future<bool> propose(String kind, String? person, Rec after, String why) => _try(() async {
    await db.from('changes').insert({'kind': kind, 'person': person, 'after': after, 'why': why});
    if (admin) { final d = await db.from('changes').select('id').eq('by_user', uid!).eq('status', 'waiting').order('at', ascending: false).limit(1).single(); await db.rpc('decide_change', params: {'cid': d['id'], 'ok': true}); await again('people'); }
    await again('changes');
  });
  Future<bool> decide(String id, bool ok) => _try(() async { await db.rpc('decide_change', params: {'cid': id, 'ok': ok}); await Future.wait([again('changes'), again('people')]); });
  Future<bool> know(String person, String? state) => _try(() async {
    state == null ? await db.from('knows').delete().eq('person', person).eq('user_id', uid!) : await db.from('knows').upsert({'user_id': uid, 'person': person, 'state': state});
    rows = {...rows, 'knows': [...of('knows').where((k) => !(k['person'] == person && k['user_id'] == uid)), if (state != null) {'user_id': uid, 'person': person, 'state': state, 'who': name ?? '', 'at': DateTime.now().toUtc().toIso8601String()}]}; touch();
  });
  Future<bool> learnt(Rec p) => _try(() async { final d = await db.from('learners').upsert({'user_id': uid, ...p}).select().single(); rows = {...rows, 'learners': [...of('learners').where((x) => x['user_id'] != uid), d]..sort((a, b) => (b['xp'] as int).compareTo(a['xp'] as int))}; touch(); });
  Future<bool> coming(String id, bool yes) => _try(() async { yes ? await db.from('rsvps').insert({'gathering': id}) : await db.from('rsvps').delete().eq('gathering', id).eq('user_id', uid!); await again('rsvps'); });
  Future<bool> answer(String id, String pick, String by) => _try(() async { await db.from('questions').update({'answer': pick, 'answer_by': by, 'answered_at': DateTime.now().toUtc().toIso8601String()}).eq('id', id); await again('questions'); });
  Future<bool> member(String user, {required String newRole, int? newHouse, List<String>? may}) => _try(() async { await db.rpc('set_member', params: {'uid': user, 'new_role': newRole, 'new_house': newHouse}); if (may != null && newRole != 'pending' && newRole != 'admin') await db.rpc('set_may', params: {'uid': user, 'what': may}); members = await _all('members', 'created_at'); touch(); });
  Future<bool> join(String user, String? person) => _try(() async { await db.rpc('confirm_person', params: {'uid': user, 'pid': person}); members = await _all('members', 'created_at'); touch(); });
  Future<bool> rename(String n) => _try(() async { await db.from('members').update({'name': n}).eq('user_id', uid!); name = n; touch(); });
  @override void dispose() { _auth?.cancel(); super.dispose(); }
}
final store = Store();

/// Puts the store above every page; a page that calls [watch] is drawn again when something changes.
class Family extends InheritedNotifier<Store> { Family({super.key, required super.child}) : super(notifier: store); }
Store watch(BuildContext c) { c.dependOnInheritedWidgetOfExactType<Family>(); return store; }
