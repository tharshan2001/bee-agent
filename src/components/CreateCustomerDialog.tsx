import { useState } from 'react'
import { toast } from 'sonner'
import { UserPlus, Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { customerService } from '@/services/customerService'
import type { CustomerRequest } from '@/types'

const DISTRICTS = [
  'Jaffna', 'Kilinochchi', 'Mannar', 'Mullaitivu', 'Vavuniya',
  'Galle', 'Hambantota', 'Matara',
]

interface Props {
  onCreated?: () => void
}

export default function CreateCustomerDialog({ onCreated }: Props) {
  const [open, setOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState<CustomerRequest>({
    firstName: '',
    lastName: '',
    phoneNumber: '',
    email: '',
    address: { street: '', addressLine2: '', city: '', district: '', postalCode: '', country: '' },
  })

  const update = <K extends keyof CustomerRequest>(key: K, value: CustomerRequest[K]) =>
    setFormData((prev) => ({ ...prev, [key]: value }))

  const updateAddress = (key: string, value: string) =>
    setFormData((prev) => ({ ...prev, address: { ...prev.address, [key]: value } }))

  const reset = () => {
    setFormData({
      firstName: '', lastName: '', phoneNumber: '',
      email: '', address: { street: '', addressLine2: '', city: '', district: '', postalCode: '', country: '' },
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.firstName.trim() || !formData.lastName.trim() || !formData.phoneNumber.trim()) {
      toast.error('First name, last name, and phone are required')
      return
    }
    if (!/^0\d{9}$/.test(formData.phoneNumber.trim())) {
      toast.error('Phone number must be 10 digits starting with 0')
      return
    }
    if (!formData.address.street.trim() || !formData.address.city.trim() || !formData.address.district || !formData.address.postalCode.trim()) {
      toast.error('Street, city, district, and postal code are required')
      return
    }

    setSubmitting(true)
    try {
      const customer = await customerService.createCustomer({
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        phoneNumber: formData.phoneNumber.trim(),
        email: formData.email?.trim() || undefined,
        address: {
          street: formData.address.street.trim(),
          addressLine2: formData.address.addressLine2.trim() || undefined,
          city: formData.address.city.trim(),
          district: formData.address.district,
          postalCode: formData.address.postalCode.trim(),
          country: formData.address.country.trim() || undefined,
        },
      })
      toast.success(`${customer.firstName} ${customer.lastName} created`)
      setOpen(false)
      reset()
      onCreated?.()
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } }
      toast.error(axiosErr?.response?.data?.message || 'Failed to create customer')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) reset() }}>
      <DialogTrigger
        render={<Button variant="outline" size="sm" />}
      >
        <UserPlus className="mr-1.5 size-4" />
        Create Customer
      </DialogTrigger>
      <DialogContent className="max-w-sm max-h-[85dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Customer</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>First Name</Label>
              <Input
                value={formData.firstName}
                onChange={(e) => update('firstName', e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Last Name</Label>
              <Input
                value={formData.lastName}
                onChange={(e) => update('lastName', e.target.value)}
                required
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Phone</Label>
            <Input
              placeholder="0771234567"
              value={formData.phoneNumber}
              onChange={(e) => update('phoneNumber', e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label>Email (optional)</Label>
            <Input
              type="email"
              value={formData.email}
              onChange={(e) => update('email', e.target.value)}
            />
          </div>
          <div className="space-y-3 border-t border-border pt-3">
            <p className="text-xs font-medium text-muted-foreground">Address</p>
            <div className="space-y-1.5">
              <Label>Street *</Label>
              <Input
                value={formData.address.street}
                onChange={(e) => updateAddress('street', e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label>Address Line 2</Label>
              <Input
                value={formData.address.addressLine2}
                onChange={(e) => updateAddress('addressLine2', e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>City *</Label>
                <Input
                  value={formData.address.city}
                  onChange={(e) => updateAddress('city', e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>District *</Label>
                <Select
                  value={formData.address.district}
                  onValueChange={(v: string | null) => updateAddress('district', v ?? '')}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    {DISTRICTS.map((d) => (
                      <SelectItem key={d} value={d}>{d}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Postal Code *</Label>
                <Input
                  value={formData.address.postalCode}
                  onChange={(e) => updateAddress('postalCode', e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Country</Label>
                <Input
                  value={formData.address.country}
                  onChange={(e) => updateAddress('country', e.target.value)}
                  placeholder="Sri Lanka"
                />
              </div>
            </div>
          </div>
          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? <><Loader2 className="mr-2 size-4 animate-spin" /> Creating...</> : 'Create Customer'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
