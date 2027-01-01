import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import '../core/family.dart';
import '../core/media.dart';
import '../core/store.dart';
import '../core/words.dart';
import '../ui/form.dart';
import '../ui/kit.dart';
import 'crop.dart';
import 'people.dart';

final _mar = [('single', 'Single', 'Babu aure'), ('married', 'Married', 'Da aure'), ('divorced', 'Divorced', 'An rabu'), ('widowed', 'Widowed', 'Gwauro')];
List<(String, String)> _pairs(List<(String, String, String)> l) => [for (final (k, e, h) in l) (k, t(e, h))];

Future<void> editMenu(BuildContext c, Person p) => sheet(c, short(p.name), (c) { final a = grown(p); void then(Future<void> Function() f) { Navigator.pop(c); f(); } final root = navKey.currentContext!; return Column(children: [
  Line(t('Photograph', 'Hoto'), left: const Icon(Icons.photo_camera_outlined), onTap: () => then(() => newFace(root, p))),
  Line(t('About', 'Bayani'), left: const Icon(Icons.badge_outlined), onTap: () => then(() => editAbout(root, p))),
  if (p.gen > 0 && a) Line(t('Marriage', 'Aure'), left: const Icon(Icons.favorite_outline_rounded), onTap: () => then(() => go(root, RowsPage(p.id, 'marriages')))),
  if (p.gen > 0) Line(t('Schooling', 'Karatu'), left: const Icon(Icons.school_outlined), onTap: () => then(() => go(root, RowsPage(p.id, 'studies')))),
  if (p.gen > 0 && a) Line(t('Work', 'Aiki'), left: const Icon(Icons.work_outline_rounded), onTap: () => then(() => go(root, RowsPage(p.id, 'jobs')))),
  if (p.gen > 0) Line(t('Interests', 'Sha’awa'), left: const Icon(Icons.interests_outlined), onTap: () => then(() => likes(root, p))),
  if (p.gen > 0) Line(t('Remove from the records', 'Cire daga bayanai'), left: const Icon(Icons.person_remove_outlined), onTap: () => then(() => removePerson(root, p)))]); });

Future<void> removePerson(BuildContext c, Person p) async {
  final r = await form(c, t('Remove ${short(p.name)}?', 'Cire ${short(p.name)}?'), [F('why', t('Why?', 'Don me?'), need: true)], yes: t('Remove', 'Cire'), text: store.ix.kidsOf(p.id).isNotEmpty ? t('Their children stay in the records but will no longer be joined to the tree.', '’Ya’yansa za su kasance a bayanai amma ba za su haɗu da bishiya ba.') : t('The super admin can bring them back from Records.', 'Babban mai kula zai iya dawo da shi daga Bayanai.'));
  if (r != null) await say(store.propose('remove', p.id, {}, r['why']), store.admin ? t('Removed', 'An cire') : t('Sent for approval', 'An aika don amincewa'));
}
Future<void> editAbout(BuildContext c, Person p) async {
  final s = store, mine = s.edits(p), adult = grown(p), raw = s.of('people').firstWhere((x) => x['id'] == p.id), up = s.ix[p.parent], upWed = s.wed[p.parent] ?? const <Marriage>[], start = <String, dynamic>{for (final k in ['name', 'surname', 'byname', 'sex', 'born_on', 'born', 'birth_place', 'place', 'about', 'note', 'note_ha', 'mother', 'marriage', 'died_on', 'died', 'kids_surname', 'marital']) k: raw[k], 'phone': p.phone, 'email': p.email, 'share': p.share};
  final r = await form(c, mine ? t('Edit', 'Gyara') : t('Suggest a change', 'Ba da shawarar gyara'), [
    F('name', t('First name, with any title', 'Suna na farko, tare da laƙabin girma'), need: true, max: 120), F('surname', t('Last name', 'Sunan mahaifi'), hint: lastName(p, up, upWed)), F('byname', t('Known as', 'Laƙabi')),
    F('sex', t('Male or female', 'Namiji ko mace'), kind: Ask.one, opts: [('m', t('Male', 'Namiji')), ('f', t('Female', 'Mace'))]),
    F('born_on', t('Date of birth', 'Ranar haihuwa'), kind: Ask.date), F('born', t('Or only the year', 'Ko shekarar kawai'), kind: Ask.year, when: (v) => v['born_on'] == null), F('birth_place', t('Born in', 'Wurin haihuwa'), kind: Ask.word, say: content.towns), F('place', t('Lives in', 'Wurin zama'), kind: Ask.word, say: content.towns, hint: s.ix.home(p)?.place),
    if (adult && p.died == null) ...[F('marital', t('Married or not', 'Aure'), kind: Ask.one, opts: _pairs(_mar)), if (mine) ...[F('phone', t('Phone', 'Waya'), kind: Ask.phone), F('email', t('Email', 'Imel'), kind: Ask.mail), if (s.admin || s.me == p.id) F('share', t('Let the family see these', 'Bari iyali su gani'), kind: Ask.yes, help: t('When this is off, only the person, their house lead and the super admin see the number and email.', 'Idan a kashe yake, mai shafin, shugaban gidansa da babban mai kula ne kaɗai ke ganin lambar da imel.'))]],
    if (p.gen == 1 && (s.admin || !mine)) F('mother', t('Mother', 'Mahaifiya'), kind: Ask.one, opts: [for (final w in s.of('wives')) ('${w['key']}', '${w['name']}')]),
    if (p.gen > 1 && upWed.length > 1) F('marriage', up?.f == true ? t('Father', 'Mahaifi') : t('Mother', 'Mahaifiya'), kind: Ask.one, opts: [for (final m in upWed) (m.id, m.spouse)]),
    F('died_on', t('Date of death', 'Ranar rasuwa'), kind: Ask.date), F('died', t('Or only the year', 'Ko shekarar kawai'), kind: Ask.year, when: (v) => v['died_on'] == null),
    F('about', t('In a few words', 'A taƙaice'), kind: Ask.long, max: 1500, hint: t('What they are like, what they care about', 'Halinsu, da abin da suka damu da shi')), F('note', t('Note for the family', 'Bayani ga iyali'), kind: Ask.long), if (mine) F('note_ha', t('The note in Hausa', 'Bayanin da Hausa'), kind: Ask.long), F('kids_surname', t('Last name for their children, if it is shown wrongly', 'Sunan mahaifin ’ya’yansu, idan an nuna shi da kuskure')),
    if (!mine) F('why', t('How do you know this?', 'Ta yaya ka san wannan?'), need: true, hint: t('My mother told me', 'Mahaifiyata ta gaya mini'))], start: start, yes: mine ? null : t('Send for approval', 'Aika don amincewa'),
    wrong: (v) { final b = v['born_on'] != null ? int.parse('${v['born_on']}'.substring(0, 4)) : v['born'] as int?, d = v['died_on'] != null ? int.parse('${v['died_on']}'.substring(0, 4)) : v['died'] as int?; if (b != null && d != null && d < b) return t('The year of death must be after the birth year', 'Shekarar rasuwa ta kasance bayan ta haihuwa'); if (b != null && up?.born != null && b < up!.born! + 12) return t('Their parent was born in ${up.born}', 'An haifi mahaifinsa a ${up.born}'); return null; });
  if (r == null) return; final why = r.remove('why') as String? ?? ''; if (r.isEmpty) return;
  if (r['born_on'] != null) r['born'] = int.parse('${r['born_on']}'.substring(0, 4)); if (r['died_on'] != null) r['died'] = int.parse('${r['died_on']}'.substring(0, 4));
  await say(mine ? s.savePerson(p.id, r) : s.propose('edit', p.id, r, why), mine ? t('Saved', 'An adana') : t('Sent for approval', 'An aika don amincewa'));
}
Future<void> addChild(BuildContext c, Person p) async {
  final r = await form(c, t('Add a child of ${short(p.name)}', 'Ƙara ɗan ${short(p.name)}'), [F('name', t('First name', 'Suna na farko'), need: true, max: 120), F('sex', t('Son or daughter', 'Ɗa ko ’ya'), kind: Ask.one, need: true, opts: [('m', t('Son', 'Ɗa')), ('f', t('Daughter', '’Ya'))]), F('born', t('Born in, the year', 'Shekarar haihuwa'), kind: Ask.year), F('byname', t('Known as', 'Laƙabi')), if (!store.admin) F('why', t('How do you know this?', 'Ta yaya ka san wannan?'), need: true)], yes: store.admin ? t('Add', 'Ƙara') : t('Send for approval', 'Aika don amincewa'));
  if (r == null) return; final why = r.remove('why') as String? ?? ''; await say(store.propose('add', null, {...r, 'parent': p.id}, why), store.admin ? t('Saved', 'An adana') : t('Sent for approval', 'An aika don amincewa'));
}
Future<void> likes(BuildContext c, Person p) async {
  final r = await form(c, t('Interests', 'Sha’awa'), [F('interests', t('What do they like?', 'Me suke so?'), kind: Ask.many, list: 'INTERESTS'), if (grown(p) && p.died == null) ...[F('open_to', t('Open to', 'A shirye yake don'), kind: Ask.many, list: 'OPEN_TO'), F('cv', t('Link to a CV, for example on Google Drive', 'Mahaɗin CV, misali a Google Drive'), kind: Ask.link, hint: 'https://drive.google.com/…')]], start: {'interests': p.interests, 'open_to': p.openTo, 'cv': p.cv});
  if (r != null && r.isNotEmpty) await say(store.savePerson(p.id, r), t('Saved', 'An adana'));
}
/// Choose, move and size a picture, then keep it on the family's private shelf.
Future<void> newFace(BuildContext c, Person p) async {
  final from = await source(c); if (from == null) return; try { final x = await ImagePicker().pickImage(source: from, maxWidth: 2400, maxHeight: 2400, requestFullMetadata: false); if (x == null || !c.mounted) return; final b = await go(c, Crop(await x.readAsBytes())); if (b == null) return; toast(t('Adding the picture…', 'Ana ƙara hoto…')); final k = await putFamily(b); await say(store.savePerson(p.id, {'photo': k.path}), t('Saved', 'An adana')); } catch (e) { debugPrint('$e'); toast(t('That picture could not be added', 'An kasa ƙara hoton'), bad: true); }
}
Future<ImageSource?> source(BuildContext c) => sheet<ImageSource>(c, t('Where is the picture?', 'Ina hoton yake?'), (c) => Column(children: [Line(t('On this phone', 'A wannan waya'), left: const Icon(Icons.photo_library_outlined), onTap: () => Navigator.pop(c, ImageSource.gallery)), Line(t('Take one now', 'Ɗauka yanzu'), left: const Icon(Icons.photo_camera_outlined), onTap: () => Navigator.pop(c, ImageSource.camera))]));

/// Marriages, schooling or work, one line at a time.
class RowsPage extends StatelessWidget {
  final String id, table; const RowsPage(this.id, this.table, {super.key});
  List<F> get _f => switch (table) {
    'marriages' => [F('spouse', t('Full name', 'Cikakken suna'), need: true), F('status', t('How it stands', 'Yadda yake'), kind: Ask.one, need: true, opts: [('married', t('Still together', 'Suna tare')), ('divorced', t('Divorced', 'Sun rabu')), ('widowed', t('Widowed', 'Mutuwa ta raba'))]), F('year_from', t('Married in', 'Shekarar aure'), kind: Ask.year), F('year_to', t('Ended in, if it has', 'Shekarar rabuwa, idan an rabu'), kind: Ask.year), F('place', t('Where', 'A ina'), kind: Ask.word, say: content.towns)],
    'studies' => [F('level', t('Level', 'Mataki'), kind: Ask.word, list: 'LEVELS', need: true), F('field', t('Course', 'Fannin karatu'), kind: Ask.word, list: 'FIELDS'), F('school', t('School', 'Makaranta'), kind: Ask.word, say: content.schools), F('place', t('Town or country', 'Gari ko ƙasa'), kind: Ask.word, say: content.towns), F('year_from', t('Started', 'An fara'), kind: Ask.year), F('year_to', t('Finished', 'An gama'), kind: Ask.year), F('now', t('Still studying there', 'Yana can har yanzu'), kind: Ask.yes)],
    _ => [F('title', t('Work', 'Aiki'), kind: Ask.word, list: 'WORK', need: true), F('rank', t('Rank or position', 'Matsayi'), kind: Ask.word, list: 'RANKS'), F('employer', t('Where they work', 'Wurin aiki')), F('place', t('Town or country', 'Gari ko ƙasa'), kind: Ask.word, say: content.towns), F('year_from', t('Started', 'An fara'), kind: Ask.year), F('year_to', t('Ended', 'An gama'), kind: Ask.year), F('now', t('Still doing this', 'Yana yi har yanzu'), kind: Ask.yes)] };
  @override Widget build(BuildContext context) {
    final s = watch(context), p = s.ix[id]; if (p == null) return const SizedBox(); final l = s.of(table).where((r) => r['person'] == id).toList(), name = switch (table) { 'marriages' => t('Marriage', 'Aure'), 'studies' => t('Schooling', 'Karatu'), _ => t('Work', 'Aiki') };
    Future<void> edit([Rec? r]) async { final v = await form(context, name, _f, start: r ?? {if (table == 'marriages') 'status': 'married', 'now': table == 'jobs'}, remove: r == null ? null : t('Remove', 'Cire')); if (v == null) return; if (v['~remove'] == true) { await say(s.drop(table, r!['id']), t('Removed', 'An cire')); return; } await say(s.put(table, {if (r != null) 'id': r['id'] else ...{'person': id, if (table == 'marriages') ...{'status': 'married', 'ord': l.length} else 'now': table == 'jobs'}, ...v}).then((x) => x != null), t('Saved', 'An adana')); }
    return Leaf(title: name, children: [if (l.isEmpty) nothing(context, t('Nothing written yet.', 'Ba a rubuta komai ba tukuna.')) else Lines(children: [for (final r in l) Line(switch (table) { 'marriages' => '${r['spouse']}', 'studies' => [word('LEVELS', r['level']), if (r['field'] != null) word('FIELDS', r['field'])].join(', '), _ => word('WORK', r['title']) }, strong: true, sub: [r['school'] ?? r['employer'], r['place'], span(r['year_from'], r['year_to'], r['now'] == true || r['status'] == 'married')].where((x) => '${x ?? ''}'.isNotEmpty).join(', '), onTap: () => edit(r))]), Btn(table == 'marriages' ? (p.f ? t('Add a husband', 'Ƙara miji') : t('Add a wife', 'Ƙara mata')) : t('Add', 'Ƙara'), kind: Kind.solid, icon: Icons.add_rounded, wide: true, onTap: edit)]);
  }
}
