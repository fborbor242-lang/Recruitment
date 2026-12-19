import React, { useEffect, useState } from 'react'
import { Plus, ChevronDown, Edit, ToggleLeft, ToggleRight, Trash2 } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import LoadingSpinner from '../../components/LoadingSpinner'
import api from '../../lib/axios'
import { adminNav } from './adminNav'

export default function AdminCategories() {
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ name: '', description: '', iconName: '' })
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState(null)
  const [search, setSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)

  useEffect(() => {
    api.get('/categories/admin')
      .then((res) => setCategories(res.data.data.categories))
      .catch((err) => setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to load categories.' }))
      .finally(() => setLoading(false))
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (editing) {
        const res = await api.put(`/categories/${editing}`, form)
        setCategories(categories.map((c) => c.id === editing ? res.data.data.category : c))
        setMessage({ type: 'success', text: 'Category updated.' })
        setEditing(null)
      } else {
        const res = await api.post('/categories', form)
        setCategories([...categories, res.data.data.category])
        setMessage({ type: 'success', text: 'Category created.' })
      }
      setForm({ name: '', description: '', iconName: '' })
      setFormOpen(false)
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed.' })
    } finally {
      setSaving(false)
      setTimeout(() => setMessage(null), 3000)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this category?')) return
    try {
      await api.delete(`/categories/${id}`)
      setCategories(categories.filter((c) => c.id !== id))
      setMessage({ type: 'success', text: 'Category deleted.' })
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to delete category.' })
    }
  }

  const toggleCategory = async (category) => {
    try {
      const res = await api.put(`/categories/${category.id}`, { isActive: !category.isActive })
      setCategories((current) => current.map((item) => item.id === category.id ? { ...item, ...res.data.data.category } : item))
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to update category status.' })
    }
  }

  const startEdit = (cat) => {
    setEditing(cat.id)
    setForm({ name: cat.name, description: cat.description || '', iconName: cat.iconName || '' })
    setFormOpen(true)
  }

  return (
    <DashboardLayout navItems={adminNav} title="Job Categories">
      <div className="space-y-6">
        <section className="card">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-semibold">{editing ? 'Edit Category' : 'Add Category'}</h2>
            <button
              type="button"
              onClick={() => setFormOpen((open) => !open)}
              aria-expanded={formOpen}
              aria-controls="category-form"
              className="btn-secondary inline-flex items-center gap-2 px-3 py-2 text-sm"
            >
              {formOpen ? 'Hide form' : editing ? 'Show form' : 'Add category'}
              <ChevronDown className={`h-4 w-4 transition-transform ${formOpen ? 'rotate-180' : ''}`} />
            </button>
          </div>
          {message && <div className={`mb-3 p-2 rounded text-sm ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>{message.text}</div>}
          <form
            id="category-form"
            onSubmit={handleSubmit}
            className={formOpen ? 'mt-4 grid grid-cols-1 items-end gap-3 sm:grid-cols-2 xl:grid-cols-4' : 'hidden'}
          >
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Name *</label>
              <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Description</label>
              <textarea rows={1} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field resize-y" />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Icon Name <span className="text-gray-400">(Lucide)</span></label>
              <input type="text" value={form.iconName} onChange={(e) => setForm({ ...form, iconName: e.target.value })} className="input-field" placeholder="e.g. Monitor" />
            </div>
            <div className="flex gap-2">
              <button type="submit" disabled={saving} className="btn-primary text-sm py-2 px-4 flex items-center gap-1">
                <Plus className="w-4 h-4" /> {editing ? 'Update' : 'Add'}
              </button>
              {editing && <button type="button" onClick={() => { setEditing(null); setForm({ name: '', description: '', iconName: '' }); setFormOpen(false) }} className="btn-secondary text-sm py-2 px-3">Cancel</button>}
            </div>
          </form>
        </section>

        <section className="card">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="font-semibold">All Categories <span className="text-gray-400 font-normal text-sm">({categories.length})</span></h2>
            <input value={search} onChange={(event) => setSearch(event.target.value)} className="input-field py-2 text-sm sm:max-w-xs" placeholder="Search categories" aria-label="Search categories" />
          </div>
          {loading ? <LoadingSpinner /> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[40rem] text-sm">
                <thead className="sticky top-0 z-10 bg-gradient-to-r from-primary-800 to-primary-900">
                  <tr className="border-b border-primary-700 text-left text-xs uppercase tracking-wide text-white">
                    <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Name</th>
                    <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Slug</th>
                    <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Jobs</th>
                    <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Status</th>
                    <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {categories.filter((cat) => `${cat.name} ${cat.slug}`.toLowerCase().includes(search.toLowerCase())).map((cat) => (
                    <tr key={cat.id} className="hover:bg-gray-50">
                      <td className="whitespace-nowrap px-4 py-2.5 font-medium">{cat.name}</td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-gray-500 text-xs">{cat.slug}</td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-gray-500">{cat._count?.jobs || 0}</td>
                      <td className="whitespace-nowrap px-4 py-2.5">
                        <span className={`badge ${cat.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{cat.isActive ? 'Active' : 'Inactive'}</span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => startEdit(cat)}
                            title="Edit category"
                            aria-label={`Edit ${cat.name}`}
                            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-primary-700 transition-colors hover:bg-primary-50 hover:text-primary-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                          >
                            <Edit className="h-5 w-5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleCategory(cat)}
                            title={cat.isActive ? 'Deactivate category' : 'Activate category'}
                            aria-label={`${cat.isActive ? 'Deactivate' : 'Activate'} ${cat.name}`}
                            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-primary-50 hover:text-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                          >
                            {cat.isActive ? <ToggleRight className="h-5 w-5" /> : <ToggleLeft className="h-5 w-5" />}
                          </button>
                          {cat._count?.jobs === 0 && (
                            <button
                              type="button"
                              onClick={() => handleDelete(cat.id)}
                              title="Delete unused category"
                              aria-label={`Delete ${cat.name}`}
                              className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-red-600 transition-colors hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                            >
                              <Trash2 className="h-5 w-5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  )
}
