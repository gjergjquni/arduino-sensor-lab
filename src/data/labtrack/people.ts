import type { Person } from '../../types/labtrack'

export const PROFESSOR_ID = 'prof-1'

export const people: Person[] = [
  { id: PROFESSOR_ID, name: 'Profesoresha', role: 'professor', placeholder: true },
  { id: 'stu-1', name: 'Student 1', role: 'student', placeholder: true },
  { id: 'stu-2', name: 'Student 2', role: 'student', placeholder: true },
  { id: 'stu-3', name: 'Student 3', role: 'student', placeholder: true },
  { id: 'stu-4', name: 'Student 4', role: 'student', placeholder: true },
]

export const students = people.filter((p) => p.role === 'student')

export function getPerson(id: string): Person | undefined {
  return people.find((p) => p.id === id)
}
