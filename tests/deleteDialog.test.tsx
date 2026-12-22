import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('../src/config', () => ({
  GRACE_DAYS: 30,
  LOADING_DELAY_MS: 300,
  TOAST_MS: 6000,
  PER_PAGE: 25,
  SUPABASE_URL: 'https://x.supabase.co',
  SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
}))
vi.mock('../src/lib/supabase', () => ({ supabase: {} }))

import { DeleteDialog } from '../src/pages/UserPage'

afterEach(cleanup)

const setup = (remove = vi.fn().mockResolvedValue({})) => {
  const onDone = vi.fn()
  render(
    <DeleteDialog
      name="Ananya Rao"
      email="ananya.rao@example.com"
      apps={['vibeboard', 'nxt']}
      initial={null}
      onClose={() => {}}
      onDone={onDone}
      remove={remove}
      now={new Date('2026-12-22T12:00:00Z')}
    />,
  )
  return { remove, onDone }
}

describe('DeleteDialog', () => {
  it('stays off until the email typed matches exactly', () => {
    const { remove } = setup()
    const button = screen.getByRole('button', { name: 'Delete account' })
    expect(button).toHaveProperty('disabled', true)
    fireEvent.change(screen.getByLabelText('Type their email to confirm'), { target: { value: 'ananya.rao@ex' } })
    expect(button).toHaveProperty('disabled', true)
    fireEvent.click(button)
    expect(remove).not.toHaveBeenCalled()
    fireEvent.change(screen.getByLabelText('Type their email to confirm'), { target: { value: 'ananya.rao@example.com' } })
    expect(button).toHaveProperty('disabled', false)
  })

  it('shows the date 30 days out and the email note only for the whole account', () => {
    setup()
    expect(screen.getByText('21 January 2027')).toBeTruthy()
    expect(screen.getByText(/We email them about it/)).toBeTruthy()
    fireEvent.click(screen.getByLabelText(/Only nxt data/))
    expect(screen.queryByText(/We email them about it/)).toBeNull()
    expect(screen.getByRole('button', { name: 'Delete app data' })).toBeTruthy()
  })

  it('deletes one app with the typed email', async () => {
    const { remove, onDone } = setup()
    fireEvent.click(screen.getByLabelText(/Only vibeboard data/))
    fireEvent.change(screen.getByLabelText('Type their email to confirm'), { target: { value: 'ananya.rao@example.com' } })
    fireEvent.click(screen.getByRole('button', { name: 'Delete app data' }))
    expect(remove).toHaveBeenCalledWith('vibeboard', 'ananya.rao@example.com')
    await vi.waitFor(() => expect(onDone).toHaveBeenCalledWith('vibeboard'))
  })
})
