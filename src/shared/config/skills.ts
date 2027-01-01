import type { Skill } from '../api/types'

export type SkillInfo = {
  skill: Skill
  path: string
  name: string
  format: string
  description: string
  partName: 'Part' | 'Passage'
  partCount: number
  examMinutes: number
}

export const SKILLS: SkillInfo[] = [
  {
    skill: 'LISTENING',
    path: 'listening',
    name: 'Listening',
    format: '4 parts, 40 questions, 32 minutes',
    description: 'Conversations and talks, from booking a room to a university lecture.',
    partName: 'Part',
    partCount: 4,
    examMinutes: 32,
  },
  {
    skill: 'READING',
    path: 'reading',
    name: 'Reading',
    format: '3 passages, 40 questions, 60 minutes',
    description: 'Three long academic texts, with every question type you will meet on the day.',
    partName: 'Passage',
    partCount: 3,
    examMinutes: 60,
  },
]

export const skillInfo = (skill: Skill) => SKILLS.find((item) => item.skill === skill)!
