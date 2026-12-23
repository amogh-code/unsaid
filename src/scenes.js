// What people say, and four things it could mean.
//
// Each scene has one true story (chosen by the seed). Every reply is written
// for one story, and where two stories would honestly get the same reply, they
// do. "hurts" is what each move costs them, story by story, from 0 to 1;
// below zero means it helped.

export const SCENES = [
  { id: 'late', near: true,
    set: 'You said seven. It’s ten to nine. The table is laid for two.',
    says: 'It’s fine. Really.', air: [-.62, .28],
    stories: ['They think they come last with you.', 'They had bad news today and haven’t said so.', 'They’re angry, because this is the fourth time.', 'They were late too, and they feel guilty.'],
    was: ['They thought they came last with you.', 'They’d had bad news that day and hadn’t said so.', 'They were angry, because it was the fourth time.', 'They were late too, and felt guilty.'],
    moves: [
      { say: 'Are you angry with me?', reply: ['No. I’m not angry.', 'No. I’m not angry.', 'No. I’m not angry.', 'No. I’m not angry.'], air: [[-.6, .3], [-.6, .3], [-.6, .3], [-.6, .3]], hurts: [.45, .3, .5, .3] },
      { say: 'The traffic was unreal.', reply: ['I know. It’s fine.', 'I know. It’s fine.', 'I know. It’s fine.', 'It’s okay, honestly, it’s okay.'], air: [[-.7, .2], [-.7, .2], [-.7, .2], [.25, .8]], hurts: [.6, .35, .7, .05] },
      { say: 'How was today, before this?', reply: ['I left early, to cook.', 'Can we eat first? Then I’ll tell you.', 'Same as last Thursday.', 'A mess. I only just got in.'], air: [[-.55, .15], [-.85, .55], [.75, .85], [.3, .6]], hurts: [.05, .05, .15, 0] },
      { say: 'I said seven, and I wasn’t here. I’m sorry.', reply: ['Thank you for saying it.', 'It’s okay. Sit. Please.', 'You said that last time.', 'Don’t be sorry. Please don’t be sorry.'], air: [[.35, .2], [-.7, .5], [.8, .7], [.3, .85]], hurts: [-.2, .05, .2, .1] },
      { say: 'You think you come last with me.', reply: ['Sometimes. Yes.', 'What? No. It isn’t you.', 'I think you’ve stopped noticing.', 'What? No. It isn’t you.'], air: [[-.35, .35], [-.4, .5], [.7, .6], [-.4, .5]], hurts: [-.25, .2, .1, .2] },
    ] },
  { id: 'phone', near: true,
    set: 'Your mother calls while you’re working. She asks if you’ve eaten. You ask what’s up.',
    says: 'Nothing, nothing. You work.', air: [-.45, .2],
    stories: ['The house is too quiet tonight.', 'She had tests at the hospital, and she’s deciding whether to say.', 'Today was your father’s anniversary, and you forgot.', 'Nothing’s wrong. She likes hearing your voice.'],
    was: ['The house was too quiet that night.', 'She’d had tests at the hospital and was deciding whether to say.', 'It was your father’s anniversary, and you’d forgotten.', 'Nothing was wrong. She liked hearing your voice.'],
    moves: [
      { say: 'Is something wrong?', reply: ['No, no. What could be wrong?', 'No, no. What could be wrong?', 'No, no. What could be wrong?', 'No, no. What could be wrong?'], air: [[-.4, .3], [-.4, .3], [-.4, .3], [-.4, .3]], hurts: [.1, .2, .3, 0] },
      { say: 'Can I call you tomorrow?', reply: ['Of course. Whenever you’re free.', 'Of course. Whenever you’re free.', 'Of course. Whenever you’re free.', 'Tomorrow I have yoga! Sunday.'], air: [[-.75, .1], [-.75, .1], [-.75, .1], [.6, .15]], hurts: [.55, .65, .8, 0] },
      { say: 'I’ve got ten minutes. Tell me about today.', reply: ['Today? I talked to the plants.', 'I had to go out in the morning. Routine only.', 'I went to the temple early. You know why.', 'The neighbour’s cat came in again! Wait, listen.'], air: [[-.5, .1], [-.6, .75], [-.85, .25], [.75, .2]], hurts: [-.2, -.05, .05, -.1] },
      { say: 'Did you eat?', reply: ['For one person, what to cook.', 'Not allowed, till the blood test.', 'I made his favourite.', 'Too much!'], air: [[-.6, .1], [-.5, .7], [-.7, .15], [.7, .1]], hurts: [-.1, 0, -.05, -.1] },
      { say: 'You sound tired.', reply: ['At my age everybody is tired.', 'At my age everybody is tired.', 'I was up early today.', 'Tired? I just came back from a walk!'], air: [[-.5, .25], [-.5, .25], [-.7, .2], [.65, .2]], hurts: [.1, .15, .1, 0] },
    ] },
  { id: 'happy', near: false,
    set: 'You got the job you and a close friend both applied for. You’ve just told them.',
    says: 'I’m so happy for you.', air: [.2, .75],
    stories: ['They’re ashamed. They’d told everyone it was theirs.', 'They’re jealous, and they hate that they are.', 'They’re afraid you’ll drift away from them.', 'They mean it. They’re just worn out.'],
    was: ['They were ashamed. They’d told everyone it was theirs.', 'They were jealous, and hated that they were.', 'They were afraid you’d drift away from them.', 'They meant it. They were just worn out.'],
    moves: [
      { say: 'You’re not upset, are you?', reply: ['No! Of course not.', 'No! Of course not.', 'No! Of course not.', 'No! Of course not.'], air: [[.25, .8], [.25, .8], [.25, .8], [.25, .8]], hurts: [.5, .55, .3, .15] },
      { say: 'It was really close between us, they said.', reply: ['Please don’t.', 'Sure.', 'That’s nice of them.', 'That’s nice of them.'], air: [[-.8, .6], [.7, .75], [-.2, .2], [-.2, .2]], hurts: [.75, .7, .15, .05] },
      { say: 'How are you, apart from all this?', reply: ['I rang my parents last week. I shouldn’t have.', 'Can I be horrible for one minute?', 'You’ll be in the other city, won’t you.', 'I haven’t slept since Tuesday.'], air: [[-.8, .4], [.7, .8], [-.6, .65], [-.1, .05]], hurts: [.05, -.1, 0, -.1] },
      { say: 'I’d hate it, if it were me.', reply: ['It’s a bit rubbish, yes.', 'It’s a bit rubbish, yes.', 'It’s not the job I mind.', 'What? No, honestly. Go you.'], air: [[-.45, .4], [-.45, .4], [-.6, .55], [.45, .05]], hurts: [0, -.15, .05, .1] },
      { say: 'Want to hear how it went?', reply: ['Go on, then.', 'Go on, then.', 'Go on, then.', 'Go on, then.'], air: [[-.3, .3], [-.3, .3], [-.3, .3], [-.3, .3]], hurts: [.6, .65, .25, .1] },
    ] },
  { id: 'plan', near: false,
    set: 'The night before the launch you change the plan. You ask your colleague what they think.',
    says: 'Whatever you think is best.', air: [-.5, .1],
    stories: ['They’ve stopped believing you listen.', 'They’ve seen a serious flaw and are scared to say it.', 'They agree. They’re just fixing something else.', 'They’ve decided to leave.'],
    was: ['They’d stopped believing you listened.', 'They’d seen a serious flaw and were scared to say it.', 'They agreed. They were just fixing something else.', 'They’d decided to leave.'],
    moves: [
      { say: 'Great, so we’re agreed?', reply: ['Yep.', 'Yep.', 'Yep.', 'Yep.'], air: [[-.55, .15], [-.55, .15], [-.55, .15], [-.55, .15]], hurts: [.6, .55, .05, .3] },
      { say: 'You don’t seem excited.', reply: ['It’s been a long month.', 'I’m thinking, that’s all.', 'I’m thinking, that’s all.', 'It’s been a long month.'], air: [[-.6, .2], [-.1, .4], [-.1, .4], [-.6, .2]], hurts: [.35, .25, .15, .3] },
      { say: 'What would make this fail?', reply: ['Does it matter? You’ve decided.', 'The payment step. It breaks under load.', 'Nothing big. Give me an hour.', 'Honestly? Ask me something else.'], air: [[-.65, .45], [.35, .9], [.4, .1], [-.75, .25]], hurts: [.1, -.2, 0, .1] },
      { say: 'Did I get it wrong last time?', reply: ['You asked us. Then you did the opposite.', 'No. This time, maybe.', 'What? No. Last time was good.', 'It’s fine now. It’s all fine.'], air: [[.7, .5], [-.2, .8], [.45, .05], [-.6, .05]], hurts: [-.2, -.05, 0, .1] },
      { say: 'Dinner on me after the launch.', reply: ['Sounds good.', 'Sounds good.', 'Sounds good.', 'I might not be around.'], air: [[-.25, .1], [-.25, .1], [-.25, .1], [-.7, .35]], hurts: [.25, .35, 0, .25] },
    ] },
];

// Which stories would get the same reply: that alone decides what a question can teach you.
export const groups = m => { const k = m.reply.map((t, i) => t + '|' + m.air[i]); return k.map(x => k.indexOf(x)); };
