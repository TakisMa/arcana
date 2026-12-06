import { describe, expect, it } from 'vitest'
import { arcanaTheme } from '@/plugins/vuetify'

describe('theme', () => {
  it('defines the role colors NPC chips use', () => {
    expect(arcanaTheme.colors).toMatchObject({ antagonist: expect.any(String), ally: expect.any(String) })
  })
})
