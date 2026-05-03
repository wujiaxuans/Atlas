// @vitest-environment jsdom
import React from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, test } from 'vitest'
import { Button } from '../src/renderer/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '../src/renderer/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../src/renderer/components/ui/tabs'

afterEach(() => {
  cleanup()
})

describe('renderer ui primitives', () => {
  test('dialog opens from trigger and closes from footer action', async () => {
    const user = userEvent.setup()
    render(
      <Dialog>
        <DialogTrigger asChild>
          <Button>Open organize dialog</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Organize files</DialogTitle>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="ghost">Close</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )

    await user.click(screen.getByRole('button', { name: 'Open organize dialog' }))
    expect(screen.getByRole('dialog', { name: 'Organize files' })).toBeTruthy()

    await user.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog', { name: 'Organize files' })).toBeNull()
  })

  test('tabs switch content by selected value', async () => {
    const user = userEvent.setup()
    render(
      <Tabs defaultValue="profile">
        <TabsList aria-label="Settings sections">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="config">Config</TabsTrigger>
        </TabsList>
        <TabsContent value="profile">Profile form</TabsContent>
        <TabsContent value="config">Config form</TabsContent>
      </Tabs>
    )

    expect(screen.getByText('Profile form')).toBeTruthy()
    expect(screen.queryByText('Config form')).toBeNull()

    await user.click(screen.getByRole('tab', { name: 'Config' }))

    expect(screen.getByText('Config form')).toBeTruthy()
    expect(screen.queryByText('Profile form')).toBeNull()
  })
})
