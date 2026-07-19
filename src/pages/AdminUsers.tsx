import { useState, useEffect } from 'react'
import { Navigate } from 'react-router-dom'
import { toast } from 'sonner'
import {
  PlusIcon,
  Loader2Icon,
  UsersIcon,
  PencilIcon,
  BanIcon,
  CheckCircleIcon,
} from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
  SheetClose,
} from '@/components/ui/sheet'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useAuthStore } from '@/stores/authStore'
import { userService, type UserResponse, type UserRequest, type UserUpdateRequest } from '@/services/userService'

const ROLE_VARIANT: Record<string, { variant: 'default' | 'secondary' | 'destructive' | 'outline'; className?: string }> = {
  SUPER_ADMIN: { variant: 'default', className: 'bg-destructive/10 text-destructive' },
  ADMIN: { variant: 'default' },
  AGENT: { variant: 'secondary' },
  DRIVER: { variant: 'outline' },
}

function formatDate(dateStr: string): string {
  try {
    return format(parseISO(dateStr), 'MMM d, yyyy')
  } catch {
    return dateStr
  }
}

export default function AdminUsers() {
  const currentUser = useAuthStore((s) => s.user)

  const [users, setUsers] = useState<UserResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retry, setRetry] = useState(0)
  const [selectedUser, setSelectedUser] = useState<UserResponse | null>(null)

  const [showCreateSheet, setShowCreateSheet] = useState(false)
  const [showEditSheet, setShowEditSheet] = useState(false)
  const [editingUser, setEditingUser] = useState<UserResponse | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const [form, setForm] = useState<UserRequest>({
    email: '',
    firstName: '',
    lastName: '',
    phoneNumber: '',
    role: 'AGENT',
    status: 'ACTIVE',
  })
  const [editForm, setEditForm] = useState<UserUpdateRequest>({
    email: '',
    firstName: '',
    lastName: '',
    phoneNumber: '',
  })

  if (currentUser?.role !== 'SUPER_ADMIN') {
    return <Navigate to="/" replace />
  }

  useEffect(() => {
    let cancelled = false
    userService.getAllUsers()
      .then((data) => {
        if (!cancelled) {
          setUsers(data)
          setError(null)
          setLoading(false)
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load users')
          setUsers([])
          setLoading(false)
        }
      })
    return () => { cancelled = true }
  }, [retry])

  const openCreateSheet = () => {
    setForm({
      email: '',
      firstName: '',
      lastName: '',
      phoneNumber: '',
      role: 'AGENT',
      status: 'ACTIVE',
    })
    setShowCreateSheet(true)
  }

  const openEditSheet = (user: UserResponse) => {
    setEditingUser(user)
    setEditForm({
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phoneNumber: user.phoneNumber ?? '',
    })
    setShowEditSheet(true)
  }

  const handleCreate = async () => {
    if (!form.email.trim()) { toast.error('Email is required'); return }
    if (!form.firstName.trim()) { toast.error('First name is required'); return }
    if (!form.lastName.trim()) { toast.error('Last name is required'); return }

    setSubmitting(true)
    try {
      const created = await userService.createUser(form)
      toast.success(`User ${created.firstName} ${created.lastName} created`)
      setShowCreateSheet(false)
      setUsers((prev) => [created, ...prev])
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } }
      toast.error(axiosErr?.response?.data?.message || 'Failed to create user')
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpdate = async () => {
    if (!editingUser) return
    if (!editForm.email.trim()) { toast.error('Email is required'); return }
    if (!editForm.firstName.trim()) { toast.error('First name is required'); return }
    if (!editForm.lastName.trim()) { toast.error('Last name is required'); return }

    setSubmitting(true)
    try {
      const updated = await userService.updateUser(editingUser.id, editForm)
      toast.success('User updated')
      setShowEditSheet(false)
      setEditingUser(null)
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)))
      if (selectedUser?.id === updated.id) {
        setSelectedUser(updated)
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } }
      toast.error(axiosErr?.response?.data?.message || 'Failed to update user')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeactivate = async (user: UserResponse) => {
    try {
      await userService.deleteUser(user.id)
      toast.success('User deactivated')
      setUsers((prev) =>
        prev.map((u) =>
          u.id === user.id ? { ...u, isActive: false, status: 'INACTIVE' as const } : u,
        ),
      )
      if (selectedUser?.id === user.id) {
        setSelectedUser((prev) => prev ? { ...prev, isActive: false, status: 'INACTIVE' as const } : null)
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } }
      toast.error(axiosErr?.response?.data?.message || 'Failed to deactivate user')
    }
  }

  const handleActivate = async (user: UserResponse) => {
    try {
      const activated = await userService.activateUser(user.id)
      toast.success('User activated')
      setUsers((prev) =>
        prev.map((u) => (u.id === activated.id ? activated : u)),
      )
      setSelectedUser(activated)
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } }
      toast.error(axiosErr?.response?.data?.message || 'Failed to activate user')
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-ink">User Management</h1>
        <Button onClick={openCreateSheet} size="sm">
          <PlusIcon className="size-4" />
          Create User
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2Icon className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : error ? (
        <div className="space-y-3 rounded-lg border border-destructive/30 bg-destructive/10 p-6 text-center">
          <p className="text-sm text-destructive">{error}</p>
          <Button variant="outline" size="sm" onClick={() => setRetry((c) => c + 1)}>
            Retry
          </Button>
        </div>
      ) : users.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-12 text-center">
          <UsersIcon className="size-10 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">No users found</p>
        </div>
      ) : (
        <div className="space-y-3">
          {users.map((user) => (
            <Card
              key={user.id}
              className="cursor-pointer transition-colors hover:bg-surface"
              onClick={() => setSelectedUser(user)}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">
                      {user.firstName} {user.lastName}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-body">
                      {user.email}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge
                      variant={ROLE_VARIANT[user.role]?.variant}
                      className={ROLE_VARIANT[user.role]?.className}
                    >
                      {user.role}
                    </Badge>
                    <Badge
                      variant={user.isActive ? 'default' : 'destructive'}
                      className={user.isActive ? 'bg-green/10 text-green' : undefined}
                    >
                      {user.isActive ? 'ACTIVE' : 'INACTIVE'}
                    </Badge>
                  </div>
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-body">
                  <span>{formatDate(user.createdAt)}</span>
                </div>
                <div className="mt-2 flex gap-1.5" onClick={(e) => e.stopPropagation()}>
                  <Button variant="ghost" size="xs" onClick={() => openEditSheet(user)}>
                    <PencilIcon className="size-3" />
                    Edit
                  </Button>
                  {user.isActive ? (
                    <Button variant="ghost" size="xs" onClick={() => handleDeactivate(user)}>
                      <BanIcon className="size-3" />
                      Deactivate
                    </Button>
                  ) : (
                    <Button variant="ghost" size="xs" onClick={() => handleActivate(user)}>
                      <CheckCircleIcon className="size-3" />
                      Activate
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!selectedUser} onOpenChange={(open) => !open && setSelectedUser(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">User Details</DialogTitle>
          </DialogHeader>
          {selectedUser && (
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-body">Name</span>
                <span className="font-medium text-ink">{selectedUser.firstName} {selectedUser.lastName}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-body">Email</span>
                <span className="text-ink">{selectedUser.email}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-body">Phone</span>
                <span className="text-ink">{selectedUser.phoneNumber || '—'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-body">Role</span>
                <Badge
                  variant={ROLE_VARIANT[selectedUser.role]?.variant}
                  className={ROLE_VARIANT[selectedUser.role]?.className}
                >
                  {selectedUser.role}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-body">Status</span>
                <Badge
                  variant={selectedUser.isActive ? 'default' : 'destructive'}
                  className={selectedUser.isActive ? 'bg-green/10 text-green' : undefined}
                >
                  {selectedUser.status}
                </Badge>
              </div>
              <Separator />
              <div className="flex items-center justify-between text-xs text-body">
                <span>Created</span>
                <span>{formatDate(selectedUser.createdAt)}</span>
              </div>
              <div className="flex items-center justify-between text-xs text-body">
                <span>Updated</span>
                <span>{formatDate(selectedUser.updatedAt)}</span>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Sheet open={showCreateSheet} onOpenChange={setShowCreateSheet}>
        <SheetContent side="bottom" showCloseButton={false} className="max-h-[90dvh] overflow-y-auto rounded-t-xl px-4 pb-6 pt-4">
          <SheetHeader className="px-0">
            <SheetTitle>Create User</SheetTitle>
          </SheetHeader>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input
                placeholder="user@ebee.com"
                value={form.email}
                onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
              />
            </div>
            <div className="rounded-md bg-secondary/50 p-3 text-xs text-body">
              A setup link will be sent to the user's email to create their password.
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>First Name</Label>
                <Input
                  placeholder="John"
                  value={form.firstName}
                  onChange={(e) => setForm((prev) => ({ ...prev, firstName: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Last Name</Label>
                <Input
                  placeholder="Doe"
                  value={form.lastName}
                  onChange={(e) => setForm((prev) => ({ ...prev, lastName: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Phone</Label>
              <Input
                placeholder="0771234567"
                value={form.phoneNumber}
                onChange={(e) => setForm((prev) => ({ ...prev, phoneNumber: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Role</Label>
              <Select
                value={form.role}
                onValueChange={(v: string | null) => setForm((prev) => ({ ...prev, role: (v ?? 'AGENT') as UserRequest['role'] }))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ADMIN">ADMIN</SelectItem>
                  <SelectItem value="AGENT">AGENT</SelectItem>
                  <SelectItem value="DRIVER">DRIVER</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select
                value={form.status}
                onValueChange={(v: string | null) => setForm((prev) => ({ ...prev, status: (v ?? 'ACTIVE') as UserRequest['status'] }))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">ACTIVE</SelectItem>
                  <SelectItem value="INACTIVE">INACTIVE</SelectItem>
                  <SelectItem value="LOCKED">LOCKED</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <SheetFooter className="mt-4 px-0">
            <div className="flex w-full gap-2">
              <SheetClose render={<Button variant="outline" className="flex-1" />}>
                Cancel
              </SheetClose>
              <Button className="flex-1" onClick={handleCreate} disabled={submitting}>
                {submitting && <Loader2Icon className="size-4 animate-spin" />}
                {submitting ? 'Creating...' : 'Create'}
              </Button>
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <Sheet open={showEditSheet} onOpenChange={setShowEditSheet}>
        <SheetContent side="bottom" showCloseButton={false} className="max-h-[90dvh] overflow-y-auto rounded-t-xl px-4 pb-6 pt-4">
          <SheetHeader className="px-0">
            <SheetTitle>Edit User</SheetTitle>
          </SheetHeader>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input
                placeholder="user@ebee.com"
                value={editForm.email}
                onChange={(e) => setEditForm((prev) => ({ ...prev, email: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>First Name</Label>
                <Input
                  placeholder="John"
                  value={editForm.firstName}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, firstName: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Last Name</Label>
                <Input
                  placeholder="Doe"
                  value={editForm.lastName}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, lastName: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Phone</Label>
              <Input
                placeholder="0771234567"
                value={editForm.phoneNumber}
                onChange={(e) => setEditForm((prev) => ({ ...prev, phoneNumber: e.target.value }))}
              />
            </div>
          </div>

          <SheetFooter className="mt-4 px-0">
            <div className="flex w-full gap-2">
              <SheetClose render={<Button variant="outline" className="flex-1" />}>
                Cancel
              </SheetClose>
              <Button className="flex-1" onClick={handleUpdate} disabled={submitting}>
                {submitting && <Loader2Icon className="size-4 animate-spin" />}
                {submitting ? 'Saving...' : 'Save'}
              </Button>
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  )
}
