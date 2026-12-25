export interface Helpline {
  id: number
  name: string
  phone: string
  hours: string
  languages: string[]
  priority: number
  active?: boolean
  lastVerified: string
}

export type HelplineInput = Omit<Helpline, 'id'>
