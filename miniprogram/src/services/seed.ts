import type { JournalEntry, Lang, MediaItem, MediaType, MoodId, MoodRecord } from '../models/types'
import { addDays, dateKey, timestampFor } from '../utils/date'
import { buildAnalysis } from './ai'
import { mediaService } from './media'
import { KEYS } from './keys'
import { settingsRepo } from './settings'
import { readValue, removeValue, writeValue } from './storage'

type Pair = [string, string] // [English, Simplified Chinese]

interface SeedMedia {
  kind: MediaType
  asset?: string
  thumb?: string
  durationMs?: number
  useDemoAudio?: boolean
}

interface SeedItem {
  id: string
  daysAgo: number
  time: string
  title: Pair
  body: Pair
  mood?: MoodId
  intensity?: number
  tags: Pair[]
  favorite?: boolean
  media?: SeedMedia[]
  ai?: boolean
  outdated?: boolean
  deletedDaysAgo?: number
}

const ITEMS: SeedItem[] = [
  {
    id: 'seed-01', daysAgo: 0, time: '07:55',
    title: ['Morning light', '晨光'],
    body: [
      'The kitchen was full of soft light today. I made coffee slowly and watched the steam curl up by the window. Nothing urgent happened, and that was the good part.',
      '厨房里落满了柔和的光。我慢慢煮了咖啡，看热气在窗边打卷。没有什么着急的事发生，这正是最好的部分。',
    ],
    mood: 'calm', intensity: 4,
    tags: [['morning', '晨间'], ['home', '家']],
    media: [{ kind: 'photo', asset: 'desk.jpg' }],
    ai: true,
  },
  {
    id: 'seed-02', daysAgo: 0, time: '13:10',
    title: ['Lunch, unhurried', '慢慢吃一顿午饭'],
    body: [
      'Met an old friend for lunch. We stayed so long the café started wiping tables around us. Some friendships just pick up where they left off.',
      '和一位老朋友吃了午饭。我们坐得太久，咖啡店都开始擦桌子了。有些友谊就是这样，从上次停下的地方继续。',
    ],
    mood: 'happy', intensity: 5,
    tags: [['friends', '朋友'], ['food', '美食']],
    favorite: true,
    media: [{ kind: 'photo', asset: 'cafe.jpg' }],
    ai: true,
  },
  {
    id: 'seed-03', daysAgo: 0, time: '21:20',
    title: ['A quiet page', '安静的这一页'],
    body: [
      'Rain outside, a stack of books inside. I recorded a short voice note so I would remember how calm this felt. Tomorrow can be loud again.',
      '窗外下雨，屋里是一摞书。我录了一小段声音，想记住此刻有多安静。明天再热闹也没关系。',
    ],
    mood: 'grateful', intensity: 4,
    tags: [['books', '阅读'], ['evening', '夜晚']],
    media: [{ kind: 'photo', asset: 'desk.jpg' }, { kind: 'audio', useDemoAudio: true, durationMs: 6000 }],
    ai: true, outdated: true,
  },
  {
    id: 'seed-04', daysAgo: 1, time: '08:35',
    title: ['Rain on the window', '窗上的雨'],
    body: [
      'The garden looked greener after the rain. I stood by the door for a while without doing anything useful. Sometimes that is the useful thing.',
      '雨后的小花园更绿了。我在门口站了一会儿，什么正经事也没做。有时候，这就是正经事。',
    ],
    mood: 'calm', intensity: 3,
    tags: [['rain', '雨'], ['garden', '花园']],
    media: [{ kind: 'photo', asset: 'garden.jpg' }],
  },
  {
    id: 'seed-05', daysAgo: 1, time: '19:40',
    title: ['A small win', '一个小小的胜利'],
    body: [
      'The thing I had been putting off for weeks finally clicked into place. I said the hard sentence in a meeting and the room did not fall down. Small, but I want to remember it.',
      '拖了好几周的那件事，今天终于对上了。我在会上说了那句难说的话，天并没有塌下来。很小，但我想记住。',
    ],
    mood: 'excited', intensity: 5,
    tags: [['work', '工作'], ['courage', '勇气']],
    favorite: true,
    ai: true,
  },
  {
    id: 'seed-06', daysAgo: 2, time: '11:20',
    title: ['Slow Sunday', '慢慢的周日'],
    body: [
      'Made it to the afternoon without a plan. Two naps, one bowl of noodles, and the same page read three times. A soft kind of tired.',
      '没有计划地过到了下午。睡了两次，吃了一碗面，同一页书看了三遍。是一种柔软的疲惫。',
    ],
    mood: 'tired', intensity: 3,
    tags: [['rest', '休息'], ['weekend', '周末']],
    media: [{ kind: 'photo', asset: 'sunset.jpg' }, { kind: 'photo', asset: 'sea.jpg' }],
  },
  {
    id: 'seed-07', daysAgo: 4, time: '17:45',
    title: ['Garden report', '花园报告'],
    body: [
      'The basil survived. The little mint is taking over its pot. I talked to the plants for longer than I will admit, and they seem to be listening.',
      '罗勒活下来了。小薄荷正在占领它的花盆。我和植物说话的时长，我就不承认了，但它们好像真的在听。',
    ],
    mood: 'happy', intensity: 4,
    tags: [['garden', '花园'], ['plants', '植物']],
    media: [{ kind: 'photo', asset: 'garden.jpg' }],
    ai: true,
  },
  {
    id: 'seed-08', daysAgo: 4, time: '22:05',
    title: ['Evening pages', '夜晚的纸页'],
    body: [
      'I wrote by hand tonight instead of typing. My handwriting got worse and my thoughts got slower, in a good way. I want to do this more often.',
      '今晚没有打字，而是手写。字变丑了，念头却慢了下来，是好的那种慢。想多做几次。',
    ],
    mood: 'grateful', intensity: 4,
    tags: [['journaling', '手写'], ['evening', '夜晚']],
    media: [{ kind: 'handwriting', asset: 'handwriting.jpg' }],
    ai: true,
  },
  {
    id: 'seed-09', daysAgo: 5, time: '20:15',
    title: ['A hard conversation', '一场不容易的对话'],
    body: [
      'I finally said what had been sitting in my chest for weeks. It did not go perfectly. I am proud of the saying and still shaky from it.',
      '终于把在心里压了几周的话说了出来。没有进行得很完美。我为开口这件事骄傲，但手到现在还有点抖。',
    ],
    mood: 'anxious', intensity: 4,
    tags: [['conversation', '对话'], ['courage', '勇气']],
  },
  {
    id: 'seed-10', daysAgo: 6, time: '16:30',
    title: ['Sea air', '海风'],
    body: [
      'Took the long way along the water. The wind was so strong my hair went everywhere and I stopped caring. I stayed until the light turned gold.',
      '沿着海边绕了远路。风很大，头发乱得到处都是，后来索性不管了。一直待到光线变成金色。',
    ],
    mood: 'excited', intensity: 4,
    tags: [['sea', '海'], ['walk', '散步']],
    media: [{ kind: 'photo', asset: 'sea.jpg' }],
  },
  {
    id: 'seed-11', daysAgo: 7, time: '10:10',
    title: ['Sunday market', '周日市集'],
    body: [
      'Bought too many peaches and a tiny jar of honey. The market was full of dogs and people carrying flowers. A good kind of crowded.',
      '买了太多桃子，还有一小罐蜂蜜。市集里都是狗和抱着花的人。是很好的那种拥挤。',
    ],
    mood: 'happy', intensity: 4,
    tags: [['market', '市集'], ['weekend', '周末']],
    media: [{ kind: 'photo', asset: 'picnic.jpg' }, { kind: 'photo', asset: 'cafe.jpg' }],
  },
  {
    id: 'seed-12', daysAgo: 7, time: '21:50',
    title: ['One small candle', '点一支小蜡烛'],
    body: [
      'Lit a candle after dinner and left my phone in another room. The apartment got very quiet. It felt like a room I had not visited in a while.',
      '晚饭后点了一支蜡烛，把手机留在了另一个房间。屋子变得很安静。像一个很久没去过的地方。',
    ],
    mood: 'calm', intensity: 3,
    tags: [['home', '家'], ['quiet', '安静']],
  },
  {
    id: 'seed-13', daysAgo: 8, time: '23:58',
    title: ['Deadline day', '截止日'],
    body: [
      'Everything took longer than it should have. I sent the file at 23:58 with a typo in the subject line. I am annoyed at the day, not at myself — mostly.',
      '所有事都比该有的时间长。我在 23:58 发了文件，标题里还有一个错字。我对这一天很恼火，不是对自己——大部分时候。',
    ],
    mood: 'frustrated', intensity: 4,
    tags: [['work', '工作'], ['deadline', '截止日']],
    ai: true,
  },
  {
    id: 'seed-14', daysAgo: 10, time: '08:05',
    title: ['First snow', '第一场雪'],
    body: [
      'It started snowing on the walk home. Everyone on the street stopped to look up at the same time. A small city-sized pause.',
      '回家的路上开始下雪。街上的所有人同时停下来抬头看。像整座城市一起停顿了一下。',
    ],
    mood: 'excited', intensity: 5,
    tags: [['snow', '雪'], ['city', '城市']],
    media: [{ kind: 'photo', asset: 'city.jpg' }],
  },
  {
    id: 'seed-15', daysAgo: 11, time: '15:20',
    title: ['Coffee, no plans', '咖啡，没有计划'],
    body: [
      'Sat in the corner of a café with no plans. The table wobbled. I wrote a list of things I might want, then crossed most of them out. That counts as progress.',
      '在没有计划的下午坐在咖啡店的角落。桌子有点晃。我列了一张想要的清单，又划掉了大部分。这也算进展。',
    ],
    mood: 'neutral', intensity: 3,
    tags: [['coffee', '咖啡'], ['slow', '慢下来']],
    media: [{ kind: 'photo', asset: 'cafe.jpg' }],
  },
  {
    id: 'seed-16', daysAgo: 12, time: '20:40',
    title: ['A long call home', '给家里打了一个长电话'],
    body: [
      'Mum told the story about the broken umbrella again. I let her finish it. It is one of my favourite stories now, for reasons I cannot explain.',
      '妈妈又讲了那把坏伞的故事。这次我让她讲完。现在它成了我最喜欢的故事之一，原因我说不清。',
    ],
    mood: 'grateful', intensity: 5,
    tags: [['family', '家人'], ['call', '电话']],
    favorite: true,
  },
  {
    id: 'seed-17', daysAgo: 13, time: '03:10',
    title: ['Sleepless', '睡不着'],
    body: [
      'Could not sleep. The ceiling is very familiar at 3 a.m. I made a cup of warm water and sat by the window until my thoughts got boring again.',
      '睡不着。凌晨三点的天花板我太熟悉了。倒了一杯温水，在窗边坐到念头重新变得无聊。',
    ],
    mood: 'tired', intensity: 4,
    tags: [['night', '夜晚'], ['tired', '疲惫']],
  },
  {
    id: 'seed-18', daysAgo: 14, time: '12:30',
    title: ['Picnic under the sky', '天空下的野餐'],
    body: [
      'We spread the blanket too close to the path and laughed every time someone stepped around us. The sandwiches went warm. The whole day felt like a held breath.',
      '野餐垫铺得太靠近小路，每次有人绕过去我们都会笑。三明治变温了。一整天都像屏住的一口气。',
    ],
    mood: 'happy', intensity: 5,
    tags: [['friends', '朋友'], ['picnic', '野餐']],
    favorite: true,
    media: [
      { kind: 'photo', asset: 'picnic.jpg' },
      { kind: 'video', asset: 'picnic-video.mp4', thumb: 'picnic.jpg', durationMs: 4000 },
    ],
    ai: true,
  },
  {
    id: 'seed-19', daysAgo: 365, time: '17:20',
    title: ['The same bench', '同一张长椅'],
    body: [
      'Sat on the same bench I found last year. The paint is more worn. I am not the same person, which is probably the point of remembering.',
      '坐在去年发现的那张长椅上。漆更旧了。我已经不是同一个人了，这大概就是回望的意义。',
    ],
    mood: 'calm', intensity: 4,
    tags: [['memory', '记忆'], ['sea', '海']],
    favorite: true,
    media: [{ kind: 'photo', asset: 'sea.jpg' }],
    ai: true,
  },
  {
    id: 'seed-20', daysAgo: 366, time: '21:00',
    title: ['A beginning', '一个开始'],
    body: [
      'First entry in a new notebook. Blank pages feel like a whole evening of possibilities. I wrote my name and nothing else.',
      '新本子的第一页。空白页像一整个晚上的可能性。我只写下了自己的名字，别的什么也没写。',
    ],
    mood: 'excited', intensity: 4,
    tags: [['beginnings', '开始'], ['notes', '手记']],
  },
  {
    id: 'seed-21', daysAgo: 3, time: '22:10', deletedDaysAgo: 2,
    title: ['Words I did not send', '没有发出去的话'],
    body: [
      'Drafted a message I will never send. Sometimes writing it is enough.',
      '写了一封永远不会发出去的消息。有时候写下来就够了。',
    ],
    mood: 'anxious', intensity: 3,
    tags: [['unsent', '未发送']],
  },
  {
    id: 'seed-22', daysAgo: 9, time: '18:25', deletedDaysAgo: 8,
    title: ['Old draft', '旧草稿'],
    body: [
      'Half a page from a week ago. Keeping it only made me tired, so into the bin it goes.',
      '一周前写了一半的一页。留着只让我觉得累，所以放进回收站吧。',
    ],
    mood: 'neutral', intensity: 2,
    tags: [['draft', '草稿']],
  },
]

interface ExtraCheckIn {
  daysAgo: number
  time: string
  mood: MoodId
  intensity: number
}

const EXTRA_CHECKINS: ExtraCheckIn[] = [
  { daysAgo: 0, time: '09:10', mood: 'calm', intensity: 3 },
  { daysAgo: 1, time: '09:15', mood: 'happy', intensity: 4 },
  { daysAgo: 3, time: '20:00', mood: 'calm', intensity: 2 },
  { daysAgo: 9, time: '21:30', mood: 'sad', intensity: 3 },
  { daysAgo: 15, time: '10:00', mood: 'grateful', intensity: 4 },
  { daysAgo: 16, time: '19:00', mood: 'tired', intensity: 3 },
  { daysAgo: 20, time: '08:15', mood: 'neutral', intensity: 3 },
]

function assetPath(name: string): string {
  return `/assets/demo/${name}`
}

function buildMedia(items: SeedMedia[] | undefined, entryId: string, audioPath: string | null, baseTime: number): MediaItem[] {
  if (!items || !items.length) return []
  const result: MediaItem[] = []
  items.forEach((seed, index) => {
    if (seed.useDemoAudio) {
      if (!audioPath) return
      result.push({
        id: `${entryId}-m${index}`,
        type: 'audio',
        path: audioPath,
        storage: 'local',
        durationMs: seed.durationMs || 6000,
        size: 192044,
        createdAt: baseTime,
      })
      return
    }
    if (!seed.asset) return
    result.push({
      id: `${entryId}-m${index}`,
      type: seed.kind,
      path: assetPath(seed.asset),
      storage: 'bundled',
      thumbPath: seed.thumb ? assetPath(seed.thumb) : undefined,
      durationMs: seed.durationMs,
      width: seed.kind === 'video' ? 600 : 600,
      height: seed.kind === 'video' ? 450 : 450,
      createdAt: baseTime,
    })
  })
  return result
}

export function seedDemo(language: Lang): void {
  const today = dateKey()
  const langIndex = language === 'zh-CN' ? 1 : 0
  const audioPath = mediaService.ensureDemoTone()
  const now = Date.now()
  const entries: JournalEntry[] = []

  ITEMS.forEach((item) => {
    const date = addDays(today, -item.daysAgo)
    const createdAt = timestampFor(date, item.time)
    const updatedAt = item.outdated ? createdAt + 2 * 3600 * 1000 : createdAt
    const media = buildMedia(item.media, item.id, audioPath, createdAt)
    const entry: JournalEntry = {
      id: item.id,
      title: item.title[langIndex],
      body: item.body[langIndex],
      date,
      createdAt,
      updatedAt,
      moodId: item.mood,
      moodIntensity: item.intensity,
      tags: item.tags.map((tag) => tag[langIndex]),
      favorite: !!item.favorite,
      media,
      deletedAt: item.deletedDaysAgo ? now - item.deletedDaysAgo * 86400000 : undefined,
    }
    if (item.ai) {
      entry.ai = buildAnalysis(entry, language, {
        createdAt: createdAt + 3600 * 1000,
        entryUpdatedAt: item.outdated ? createdAt : updatedAt,
      })
    }
    entries.push(entry)
  })

  const moods: MoodRecord[] = []
  entries.forEach((entry) => {
    if (entry.deletedAt || !entry.moodId) return
    moods.push({
      id: `mood-${entry.id}`,
      moodId: entry.moodId,
      intensity: entry.moodIntensity || 3,
      source: 'manual',
      date: entry.date,
      recordedAt: entry.createdAt,
      entryId: entry.id,
    })
  })
  EXTRA_CHECKINS.forEach((checkin, index) => {
    const date = addDays(today, -checkin.daysAgo)
    moods.push({
      id: `seed-checkin-${index + 1}`,
      moodId: checkin.mood,
      intensity: checkin.intensity,
      source: 'manual',
      date,
      recordedAt: timestampFor(date, checkin.time),
    })
  })

  writeValue(KEYS.entries, entries)
  writeValue(KEYS.moods, moods)

  if (!readValue<any>(KEYS.user, null)) {
    writeValue(KEYS.user, {
      id: 'demo-user',
      name: language === 'zh-CN' ? '小满' : 'Mia',
      createdAt: now,
    })
  }

  settingsRepo.update({ seeded: true })
}

export function ensureSeeded(language: Lang): boolean {
  const settings = settingsRepo.get()
  if (settings.seeded) return false
  const existing = readValue<JournalEntry[]>(KEYS.entries, [])
  if (existing.length) {
    settingsRepo.update({ seeded: true })
    return false
  }
  seedDemo(language)
  return true
}

export function resetDemoData(language: Lang): void {
  mediaService.clearAllLocalMedia()
  removeValue(KEYS.entries)
  removeValue(KEYS.moods)
  removeValue(KEYS.draft)
  removeValue(KEYS.chat)
  settingsRepo.update({ seeded: false })
  seedDemo(language)
}
