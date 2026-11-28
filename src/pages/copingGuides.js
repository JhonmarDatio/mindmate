import { BookOpen, Heart, Users, Wind } from 'lucide-react'

export const copingGuides = [
  {
    id: 'grounding',
    topic: 'Calm & Focus',
    icon: Wind,
    title: 'Find your focus when everything feels loud',
    summary: 'A short grounding routine for crowded hallways, presentations, or moments when your thoughts are racing.',
    reading: [
      'Before a class presentation, your attention might jump between the room, the clock, and everything that could go wrong. Grounding gives your attention somewhere concrete to land. You can do it quietly at your desk, with your eyes open.',
      'Pick details you can notice comfortably. You might feel your shoes against the floor, see a blue folder, or hear a fan. Give each detail a moment before moving to the next. Then choose one small action in front of you, such as opening your notes or reading the first line.',
    ],
    steps: [
      'Sit or stand somewhere comfortable and notice what is supporting your body.',
      'Name three things you can see and one sound or texture you can notice. Use whichever senses are available to you.',
      'Let your breathing settle at a comfortable pace. Then choose one action you can take in the next minute.',
    ],
    example: 'Before reporting in class, notice the edge of your desk and the sound of the fan. When your turn comes, look at the first line of your notes and start there.',
    prompt: 'What detail in your usual study space could help you come back to the present?',
  },
  {
    id: 'journaling',
    topic: 'Journaling',
    icon: BookOpen,
    title: 'Untangle a stressful day on paper',
    summary: 'Separate what happened, what you felt, and what you need with a short journal exercise.',
    reading: [
      'A rough day can start to feel like one big problem. Writing down a specific moment gives you a smaller piece to work with. A few lines on paper or in a private note are enough. You can stop whenever the writing feels unhelpful.',
      'Start with details you could explain to someone who was there. Then name the feeling and the thought that followed. “Nobody replied yet” and “They think I did a bad job” describe different things. Once you see the difference, you can choose whether to wait, ask a question, or step away for a break.',
    ],
    steps: [
      'Write one sentence about what happened using details you observed.',
      'Finish the sentences “I felt…” and “I noticed myself thinking…”.',
      'Write down one thing you need and one action you can realistically take today.',
    ],
    example: '“My group has not replied to my draft. I feel worried because the deadline is close. I will send a quick check-in asking who can review it by 6 p.m.”',
    prompt: 'What would you tell a friend who was going through the same situation?',
  },
  {
    id: 'study-breaks',
    topic: 'Movement & Rest',
    icon: Heart,
    title: 'Take a break you can return from',
    summary: 'Plan a short, gentle reset during a long study session and make it easier to restart.',
    reading: [
      'When you have been rereading the same paragraph, pause and decide what would feel restorative. A short walk, a glass of water, or a few comfortable shoulder rolls can give you a change of pace. If you prefer to stay seated, rest your eyes on something across the room.',
      'Before stepping away, leave yourself a written cue for what comes next. “Answer question two” gives you a clearer starting point than “finish everything.” After the break, try that one action and decide whether you need another pause or a different study plan.',
    ],
    steps: [
      'Leave a note with the exact page, exercise, or sentence you want to return to.',
      'Step away for a few minutes and choose a comfortable movement or quiet pause.',
      'Return to your note and try the next action. Adjust the plan if your energy has changed.',
    ],
    example: 'During an evening review, write “Try the first sample problem,” stand up to get water, then return and work through that problem before deciding what to study next.',
    prompt: 'Which kind of break leaves you more ready to pick up where you left off?',
  },
  {
    id: 'asking-for-support',
    topic: 'Social Support',
    icon: Users,
    title: 'Ask someone for the support you need',
    summary: 'Find words for reaching out to a friend, teacher, or guidance counselor when school feels heavy.',
    reading: [
      'It can be hard to explain what you are going through, especially when you are still figuring it out. You can start with one detail about how things have been lately and one request. You get to decide how much to share.',
      'Think about the kind of help you want. A friend might listen or walk with you to the guidance office. A teacher might clarify a deadline. If stress keeps affecting sleep, coursework, or everyday routines, consider asking your guidance counselor for a time to talk. You can bring a short note if speaking feels difficult.',
    ],
    steps: [
      'Choose someone you feel comfortable approaching and decide whether to message them or talk in person.',
      'Describe one thing that has been difficult and ask for a specific kind of support.',
      'If they are unavailable, try another trusted person or ask the guidance office how to schedule a conversation.',
    ],
    example: '“Hi, I have been feeling overwhelmed with school this week. Do you have ten minutes to listen after class?”',
    prompt: 'Who could you reach out to, and what would make that first message easier to send?',
  },
]
