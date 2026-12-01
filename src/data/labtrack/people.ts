import type { Role } from '../../types/labtrack'

export interface DemoAccount {
  id: string
  email: string
  password: string
  firstName: string
  lastName: string
  role: Role
}

export const DEMO_PASSWORD = 'demo1234'

/** Accounts that exist in demo mode only. With Supabase, people register themselves. */
export const demoAccounts: DemoAccount[] = [
  {
    id: 'demo-prof',
    email: 'profesoresha@uni-pr.edu',
    password: DEMO_PASSWORD,
    firstName: 'Profesoresha',
    lastName: 'Demo',
    role: 'professor',
  },
  {
    id: 'demo-jeta',
    email: 'jeta.krasniqi@uni-pr.edu',
    password: DEMO_PASSWORD,
    firstName: 'Jeta',
    lastName: 'Krasniqi',
    role: 'student',
  },
  {
    id: 'demo-armele',
    email: 'armele.thaci@uni-pr.edu',
    password: DEMO_PASSWORD,
    firstName: 'Armelë',
    lastName: 'Thaçi',
    role: 'student',
  },
  {
    id: 'demo-gjergj',
    email: 'gjergj.cuni@uni-pr.edu',
    password: DEMO_PASSWORD,
    firstName: 'Gjergj',
    lastName: 'Çuni',
    role: 'student',
  },
]
