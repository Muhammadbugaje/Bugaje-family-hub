import 'dart:async';
import 'package:flutter/material.dart';
import '../core/store.dart';
import '../core/words.dart';
import '../ui/glass.dart';
import '../ui/kit.dart';
import '../ui/theme.dart';
import 'story.dart';

class Opening extends StatelessWidget { const Opening({super.key}); @override Widget build(BuildContext context) => Scaffold(backgroundColor: indigo, body: Center(child: Column(mainAxisSize: MainAxisSize.min, children: [Image.asset('assets/img/emblem.png', width: 132), const SizedBox(height: 34), const SizedBox.square(dimension: 22, child: CircularProgressIndicator(strokeWidth: 2.2, color: Color(0xffefc46a)))]))); }

/// The gate at night, with what has to be said on a sheet below it.
class _Frame extends StatelessWidget {
  final List<Widget> children; const _Frame({required this.children});
  @override Widget build(BuildContext context) {
    watch(context); final i = context.ink, pad = MediaQuery.viewPaddingOf(context), h = MediaQuery.sizeOf(context).height, low = MediaQuery.viewInsetsOf(context).bottom, back = Navigator.of(context).canPop();
    return Scaffold(backgroundColor: indigo, resizeToAvoidBottomInset: false, body: Stack(children: [Positioned(top: 0, left: 0, right: 0, height: h * 0.56, child: Image.asset('assets/img/gate.jpg', fit: BoxFit.cover, alignment: const Alignment(0, 0.2))),
      SingleChildScrollView(reverse: low > 0, padding: EdgeInsets.only(top: low > 0 ? pad.top + 60 : h * 0.4, bottom: low), child: Container(constraints: BoxConstraints(minHeight: h * 0.6), decoration: BoxDecoration(color: i.ground, borderRadius: const BorderRadius.vertical(top: Radius.circular(36))), padding: EdgeInsets.fromLTRB(26, 30, 26, 30 + pad.bottom), child: Center(child: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 480), child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: children))))),
      Positioned(top: pad.top + 8, left: 16, right: 16, child: Row(children: [if (back) GlassButton(icon: Icons.arrow_back_rounded, symbol: 'chevron.left', label: t('Back', 'Koma'), clear: true, onTap: () => Navigator.pop(context)) else Image.asset('assets/img/emblem.png', width: 46), const Spacer(), Press(onTap: () => store.setLang(!store.ha), child: Glass(radius: 23, clear: true, padding: const EdgeInsets.symmetric(horizontal: 18), child: SizedBox(height: 46, child: Center(widthFactor: 1, child: Text(store.ha ? 'English' : 'Hausa', style: TextStyle(fontFamily: face, color: Colors.white, fontWeight: FontWeight.w600, fontSize: 16))))))]))]));
  }
}
Widget _title(BuildContext c, String s) => Padding(padding: const EdgeInsets.only(bottom: 20), child: Semantics(header: true, child: Text(s, style: Theme.of(c).textTheme.displaySmall)));
Widget _p(BuildContext c, String s) => Padding(padding: const EdgeInsets.only(bottom: 18), child: Text(s, style: Theme.of(c).textTheme.bodyLarge!.copyWith(color: c.ink.text2)));
Widget _bad(BuildContext c, String s) => s.isEmpty ? const SizedBox() : Padding(padding: const EdgeInsets.only(bottom: 16), child: Semantics(liveRegion: true, child: Text(s, style: TextStyle(color: c.ink.bad, fontWeight: FontWeight.w600, height: 1.35))));

class Door extends StatefulWidget { const Door({super.key}); @override State<Door> createState() => _DoorState(); }
class _DoorState extends State<Door> {
  final _e = TextEditingController(), _p1 = TextEditingController(); String _err = ''; bool _busy = false;
  @override void dispose() { _e.dispose(); _p1.dispose(); super.dispose(); }
  Future<void> _go() async {
    if (_e.text.trim().isEmpty || _p1.text.isEmpty) { setState(() => _err = t('Write your email and password first.', 'Fara rubuta imel da kalmar sirri.')); return; }
    setState(() { _busy = true; _err = ''; }); final r = await store.signIn(_e.text, _p1.text); if (!mounted) return;
    setState(() { _busy = false; _err = switch (r) { null => '', 'wrong' => t('That email and password do not match. Try again, or ask for a new password.', 'Imel da kalmar sirri ba su yi daidai ba. Sake gwadawa, ko ka nemi sabuwa.'), 'many' => t('Too many tries. Wait a few minutes.', 'An gwada sau da yawa. Jira ’yan mintuna.'), _ => t('Could not reach the family home. Check your connection.', 'An kasa isa gidan iyali. Duba intanet.') }; });
  }
  @override Widget build(BuildContext context) { watch(context); return _Frame(children: [_title(context, t('Welcome home', 'Barka da zuwa gida')), AutofillGroup(child: Column(children: [Field(t('Email', 'Imel'), c: _e, type: TextInputType.emailAddress, fill: const [AutofillHints.email]), Field(t('Password', 'Kalmar sirri'), c: _p1, hide: true, fill: const [AutofillHints.password], onDone: (_) => _go())])), _bad(context, _err), Btn(_busy ? t('Opening the door…', 'Ana buɗe ƙofa…') : t('Sign in', 'Shiga'), kind: Kind.solid, wide: true, busy: _busy, onTap: _go), const SizedBox(height: 10), Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [Flexible(child: Btn(t('Ask to join', 'Nemi shiga'), kind: Kind.plain, small: true, onTap: () => go(context, const Join()))), Flexible(child: Btn(t('Forgot the password', 'Na manta kalmar sirri'), kind: Kind.plain, small: true, onTap: () => go(context, const Forgot())))]), const SizedBox(height: 12), const Divider(), const SizedBox(height: 12), Btn(t('Read or hear our story', 'Karanta ko saurari tarihinmu'), icon: Icons.auto_stories_rounded, wide: true, onTap: () => go(context, const StoryPage()))]); }
}
class Join extends StatefulWidget { const Join({super.key}); @override State<Join> createState() => _JoinState(); }
class _JoinState extends State<Join> {
  final _n = TextEditingController(), _h = TextEditingController(), _e = TextEditingController(), _pw = TextEditingController(); String _err = ''; bool _busy = false;
  @override void dispose() { for (final c in [_n, _h, _e, _pw]) { c.dispose(); } super.dispose(); }
  Future<void> _go() async {
    if (_n.text.trim().length < 2 || _h.text.trim().isEmpty || !_e.text.contains('@') || _pw.text.length < 8) { setState(() => _err = t('Fill in all four. The password needs at least 8 characters.', 'Cika duka huɗun. Kalmar sirri ta kai aƙalla haruffa 8.')); return; }
    setState(() { _busy = true; _err = ''; }); final r = await store.accounts({'action': 'join', 'name': _n.text.trim(), 'email': _e.text.trim(), 'password': _pw.text, 'note': _h.text.trim(), 'website': ''});
    if (r['error'] != null) { if (mounted) setState(() { _busy = false; _err = switch (r['error']) { 'email_exists' => t('There is already an account with this email. Sign in instead.', 'Akwai asusu da wannan imel. Shiga kawai.'), 'weak_password' => t('Use a longer password that is harder to guess.', 'Yi amfani da kalmar sirri mai tsawo.'), 'busy' => t('Many people are joining right now. Try again in an hour.', 'Mutane da yawa na shiga yanzu. Sake gwadawa nan da awa ɗaya.'), _ => t('That did not go through. Check your connection and try again.', 'Bai yi ba. Duba intanet ka sake gwadawa.') }; }); return; }
    await store.signIn(_e.text, _pw.text); if (mounted) Navigator.of(context).popUntil((r) => r.isFirst);
  }
  @override Widget build(BuildContext context) { watch(context); return _Frame(children: [_title(context, t('Ask to join', 'Nemi shiga')), _p(context, t('The names here belong to the family, so someone from the family checks each request.', 'Sunayen da ke nan na iyali ne, saboda haka wani daga cikin iyali yana duba kowace buƙata.')), Field(t('Your full name', 'Cikakken sunanka'), c: _n, max: 120, caps: TextCapitalization.words, fill: const [AutofillHints.name]), Field(t('How do you belong to the family?', 'Mene ne dangantakarka da iyali?'), c: _h, lines: 2, max: 500, hint: t('My mother is … of the house of …', 'Mahaifiyata ita ce … ta gidan …')), Field(t('Email', 'Imel'), c: _e, type: TextInputType.emailAddress, fill: const [AutofillHints.email]), Field(t('Choose a password, at least 8 characters', 'Zaɓi kalmar sirri, aƙalla haruffa 8'), c: _pw, hide: true, max: 72, fill: const [AutofillHints.newPassword]), _bad(context, _err), Btn(t('Send my request', 'Aika buƙatata'), kind: Kind.solid, wide: true, busy: _busy, onTap: _go)]); }
}
class Forgot extends StatelessWidget { const Forgot({super.key}); @override Widget build(BuildContext context) { watch(context); return _Frame(children: [_title(context, t('Forgot the password?', 'Ka manta kalmar sirri?')), _p(context, t('Call the family member who let you in. They can make a new password for you in a few seconds, from the Members page.', 'Kira wanda ya ba ka izinin shiga. Zai iya yi maka sabuwar kalmar sirri nan take daga shafin Mambobi.')), _p(context, t('Sign in with it, then change it to your own under Your account.', 'Shiga da ita, sannan ka canja ta zuwa taka a Asusunka.')), Btn(t('Back to sign in', 'Koma shiga'), kind: Kind.solid, wide: true, onTap: () => Navigator.pop(context))]); } }
class Waiting extends StatefulWidget { const Waiting({super.key}); @override State<Waiting> createState() => _WaitingState(); }
class _WaitingState extends State<Waiting> {
  Timer? _i; @override void initState() { super.initState(); if (!demo) _i = Timer.periodic(const Duration(seconds: 20), (_) => store.enter()); } @override void dispose() { _i?.cancel(); super.dispose(); }
  @override Widget build(BuildContext context) { final s = watch(context); return _Frame(children: [_title(context, t('You are at the door', 'Kana bakin ƙofa')), _p(context, t('Thank you, ${s.name ?? ''}. Someone from the family will look at your request. This page opens by itself when they say yes.', 'Mun gode, ${s.name ?? ''}. Wani daga iyali zai duba buƙatarka. Wannan shafin zai buɗe da kansa idan ya amince.')), _p(context, t('To be quicker, call the relative who told you about the site.', 'Don sauri, kira ɗan’uwan da ya gaya maka labarin shafin.')), Btn(t('Read the story meanwhile', 'Karanta tarihi kafin nan'), icon: Icons.auto_stories_rounded, kind: Kind.solid, wide: true, onTap: () => go(context, const StoryPage())), const SizedBox(height: 10), Btn(t('Sign out', 'Fita'), wide: true, onTap: s.signOut)]); }
}
class Away extends StatefulWidget { const Away({super.key}); @override State<Away> createState() => _AwayState(); }
class _AwayState extends State<Away> { bool _busy = false; @override Widget build(BuildContext context) { watch(context); return _Frame(children: [_title(context, t('No connection', 'Babu intanet')), _p(context, t('The family’s records are never kept on the phone, so they need the internet. You can read the story without it.', 'Ba a ajiye bayanan iyali a waya, don haka suna buƙatar intanet. Kana iya karanta tarihi ba tare da shi ba.')), Btn(t('Try again', 'Sake gwadawa'), kind: Kind.solid, wide: true, busy: _busy, onTap: () async { setState(() => _busy = true); await store.enter(); if (mounted) setState(() => _busy = false); }), const SizedBox(height: 10), Btn(t('Read the story', 'Karanta tarihi'), icon: Icons.auto_stories_rounded, wide: true, onTap: () => go(context, const StoryPage()))]); } }
