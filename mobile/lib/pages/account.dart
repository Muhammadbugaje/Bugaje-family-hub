import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart' show UserAttributes;
import '../core/store.dart';
import '../core/words.dart';
import '../ui/ink.dart';
import '../ui/kit.dart';
import '../ui/theme.dart';
import 'keeper.dart';
import 'people.dart' show out;
import 'shell.dart';

class Account extends StatelessWidget {
  const Account({super.key});
  @override Widget build(BuildContext context) {
    final s = watch(context), me = s.self, th = Theme.of(context).textTheme, dark = context.ink.dark;
    return Leaf(title: t('Your account', 'Asusunka'), children: [
      Lines(children: [if (me != null) people(context, me, sub: t('Your own page', 'Shafinka'), onTap: () => openPerson(context, me)) else Line(s.name ?? '', sub: t('Not joined to anyone in the records yet', 'Ba a haɗa da kowa a bayanai ba tukuna'), left: const Icon(Icons.person_outline_rounded)), Line(roleName(s.role), sub: s.email ?? '', left: const Icon(Icons.badge_outlined))]),
      Panel(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(t('Language', 'Harshe'), style: th.titleMedium), const SizedBox(height: 10), Seg(items: const [(false, 'English'), (true, 'Hausa')], value: s.ha, onTap: s.setLang), const SizedBox(height: 22), Text(t('Light and dark', 'Haske da duhu'), style: th.titleMedium), const SizedBox(height: 10), Builder(builder: (b) => Seg(items: [('auto', t('As the phone', 'Kamar wayar')), ('light', t('Light', 'Haske')), ('dark', t('Dark', 'Duhu'))], value: s.dark == null ? 'auto' : s.dark! ? 'dark' : 'light', onTap: (v) { if (v == 'auto') { s.setDark(null); } else if ((v == 'dark') != dark) { inkTo(b, v == 'dark'); } else { s.setDark(v == 'dark'); } }))])),
      Lines(children: [Line(t('Change your name', 'Canja sunanka'), left: const Icon(Icons.edit_outlined), onTap: () => _name(context)), Line(t('Change your password', 'Canja kalmar sirri'), left: const Icon(Icons.key_rounded), onTap: () => sheet(context, t('A new password', 'Sabuwar kalmar sirri'), (_) => const _Pass())), Line(t('What is kept and who sees it', 'Abin da ake ajiyewa da wanda ke gani'), left: const Icon(Icons.shield_outlined), onTap: () => out('$site/privacy'))]),
      Btn(t('Sign out', 'Fita'), kind: Kind.red, wide: true, icon: Icons.logout_rounded, onTap: () async { if (!await sure(context, t('Sign out?', 'Ka fita?'), t('The family’s records are taken off this phone until you sign in again.', 'Za a cire bayanan iyali daga wannan waya sai ka sake shiga.'), t('Sign out', 'Fita'))) return; navKey.currentState?.popUntil((r) => r.isFirst); await s.signOut(); }),
      Padding(padding: const EdgeInsets.fromLTRB(8, 18, 8, 0), child: Text(t('To have the account itself deleted, ask the super admin through Voice of the family. Your name stays in the family tree.', 'Don a goge asusun gaba ɗaya, gaya wa babban mai kula ta Muryar iyali. Sunanka zai kasance a bishiyar iyali.'), textAlign: TextAlign.center, style: th.bodySmall))]);
  }
  Future<void> _name(BuildContext c) async { final k = TextEditingController(text: store.name); final v = await sheet<String>(c, t('Change your name', 'Canja sunanka'), (c) => TextField(controller: k, autofocus: true, textCapitalization: TextCapitalization.words, onSubmitted: (v) => Navigator.pop(c, v)), foot: (c) => Btn(t('Save', 'Adana'), kind: Kind.solid, wide: true, onTap: () => Navigator.pop(c, k.text))); if (v != null && v.trim().length > 1) await say(store.rename(v.trim()), t('Saved', 'An adana')); }
}
class _Pass extends StatefulWidget { const _Pass(); @override State<_Pass> createState() => _PassState(); }
class _PassState extends State<_Pass> {
  final _old = TextEditingController(), _new = TextEditingController(); String _bad = ''; bool _busy = false;
  @override void dispose() { _old.dispose(); _new.dispose(); super.dispose(); }
  Future<void> _go() async { if (_new.text.length < 8) { setState(() => _bad = t('Use at least eight letters or numbers.', 'Yi amfani da akalla haruffa ko lambobi takwas.')); return; } setState(() { _busy = true; _bad = ''; }); try { await db.auth.signInWithPassword(email: db.auth.currentUser!.email!, password: _old.text); } catch (_) { if (mounted) setState(() { _busy = false; _bad = t('The password you have now is not right, or there is no internet.', 'Kalmar sirri ta yanzu ba daidai ba ce, ko babu intanet.'); }); return; } try { await db.auth.updateUser(UserAttributes(password: _new.text)); if (mounted) { Navigator.pop(context); toast(t('Your password is changed', 'An canja kalmar sirrinka')); } } catch (_) { if (mounted) setState(() { _busy = false; _bad = t('That password was not accepted. Try a longer one.', 'Ba a karɓi kalmar ba. Gwada mai tsawo.'); }); } }
  @override Widget build(BuildContext context) => AutofillGroup(child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [Text(t('The one you have now', 'Ta yanzu')), const SizedBox(height: 6), TextField(controller: _old, obscureText: true, autofillHints: const [AutofillHints.password]), const SizedBox(height: 16), Text(t('The new one', 'Sabuwar')), const SizedBox(height: 6), TextField(controller: _new, obscureText: true, autofillHints: const [AutofillHints.newPassword], onSubmitted: (_) => _go()), if (_bad.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 12), child: Semantics(liveRegion: true, child: Text(_bad, style: TextStyle(color: context.ink.dark ? const Color(0xffffa69e) : const Color(0xffb3261e))))), const SizedBox(height: 18), Btn(_busy ? t('Saving', 'Ana adanawa') : t('Change it', 'Canja'), kind: Kind.solid, wide: true, onTap: _busy ? null : _go)]));
}
