import { describe, expect, it } from 'vitest'
import { daysAgo, initials, mb, providerLongName, providerName, shares, shortId, timeAgo } from '../src/lib/format'

const now = new Date('2026-12-22T12:00:00')

describe('format', () => {
  it('sizes in MB like the design', () => {
    expect(mb(0)).toBe('0 MB')
    expect(mb(30 * 1024)).toBe('<0.1 MB')
    expect(mb(0.4 * 1024 * 1024)).toBe('0.4 MB')
    expect(mb(1.8 * 1024 * 1024)).toBe('1.8 MB')
    expect(mb(61.3 * 1024 * 1024)).toBe('61 MB')
  })
  it('shares add up to 100', () => {
    expect(shares([58, 36, 6])).toEqual([58, 36, 6])
    expect(shares([1, 1, 1]).reduce((a, b) => a + b)).toBe(100)
    expect(shares([0, 0])).toEqual([0, 0])
  })
  it('says how long ago', () => {
    expect(daysAgo(null, now)).toBe('Never')
    expect(daysAgo('2026-12-22T01:00:00', now)).toBe('Today')
    expect(daysAgo('2026-12-21T23:00:00', now)).toBe('Yesterday')
    expect(daysAgo('2026-12-08T10:00:00', now)).toBe('2 weeks ago')
    expect(timeAgo('2026-12-22T11:58:00', now)).toBe('2 min ago')
    expect(timeAgo('2026-12-22T11:00:00', now)).toBe('1 hr ago')
    expect(timeAgo('2026-12-22T10:00:00', now)).toBe('2 hours ago')
    expect(timeAgo('2026-12-19T10:00:00', now)).toBe('3 days ago')
  })
  it('shortens names and ids', () => {
    expect(initials('Ananya Rao', null)).toBe('AR')
    expect(initials('Meera Kumari Joshi', null)).toBe('MJ')
    expect(initials(null, 'dev@example.com')).toBe('DE')
    expect(shortId('a1f3b000-0000-0000-0000-000000009c2e')).toBe('a1f3…9c2e')
  })
  it('names sign-in methods, including new ones', () => {
    expect(providerName('azure')).toBe('Microsoft')
    expect(providerName('twitch')).toBe('Twitch')
    expect(providerLongName('email')).toBe('Email and password')
    expect(providerLongName('email', false)).toBe('Email code')
  })
})
