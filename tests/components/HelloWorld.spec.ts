import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import HelloWorld from '@/components/HelloWorld.vue'

describe('HelloWorld.vue', () => {
  it('renders msg and increments count', async () => {
    const wrapper = mount(HelloWorld, { props: { msg: 'Vite + Vue' } })
    expect(wrapper.text()).toContain('Vite + Vue')
    await wrapper.get('button').trigger('click')
    expect(wrapper.text()).toMatch(/count is\s+1/)
  })
})
