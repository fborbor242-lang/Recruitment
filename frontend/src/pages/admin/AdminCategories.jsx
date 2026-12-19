import React, { useEffect, useState } from 'react'
import { Plus, Edit, ToggleLeft, ToggleRight, Trash2 } from 'lucide-react'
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
  }

  return (
    <DashboardLayout navItems={adminNav} title="Job Categories">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form */}
        <div className="card">
          <h2 className="font-semibold mb-4">{editing ? 'Edit Category' : 'Add Category'}</h2>
          {message && <div className={`mb-3 p-2 rounded text-sm ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>{message.text}</div>}
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
              <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Icon Name <span className="text-gray-400">(Lucide)</span></label>
              <input type="text" value={form.iconName} onChange={(e) => setForm({ ...form, iconName: e.target.value })} className="input-field" placeholder="e.g. Monitor" />
            </div>
            <div className="flex gap-2">
              <button type="submit" disabled={saving} className="btn-primary text-sm py-2 px-4 flex items-center gap-1">
                <Plus className="w-4 h-4" /> {editing ? 'Update' : 'Add'}
              </button>
              {editing && <button type="button" onClick={() => { setEditing(null); setForm({ name: '', description: '', iconName: '' }) }} className="btn-secondary text-sm py-2 px-3">Cancel</button>}
            </div>
          </form>
        </div>

        {/* Category list */}
        <div className="lg:col-span-2 card">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="font-semibold">All Categories <span className="text-gray-400 font-normal text-sm">({categories.length})</span></h2>
            <input value={search} onChange={(event) => setSearch(event.target.value)} className="input-field py-2 text-sm sm:max-w-xs" placeholder="Search categories" aria-label="Search categories" />
          </div>
          {loading ? <LoadingSpinner /> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="text-left text-gray-500 border-b border-gray-100">
                  <th className="pb-3 font-medium">Name</th>
                  <th className="pb-3 font-medium">Slug</th>
                  <th className="pb-3 font-medium">Jobs</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 font-medium">Actions</th>
                </tr></thead>
                <tbody className="divide-y divide-gray-50">
                  {categories.filter((cat) => `${cat.name} ${cat.slug}`.toLowerCase().includes(search.toLowerCase())).map((cat) => (
                    <tr key={cat.id} className="hover:bg-gray-50">
                      <td className="py-2.5 font-medium">{cat.name}</td>
                      <td className="py-2.5 text-gray-500 text-xs">{cat.slug}</td>
                      <td className="py-2.5 text-gray-500">{cat._count?.jobs || 0}</td>
                      <td className="py-2.5">
                        <span className={`badge ${cat.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{cat.isActive ? 'Active' : 'Inactive'}</span>
                      </td>
                      <td className="py-2.5">
                        <div className="flex gap-2">
                          <button onClick={() => startEdit(cat)} className="text-gray-400 hover:text-blue-600"><Edit className="w-4 h-4" /></button>
                          <button
                            onClick={() => toggleCategory(cat)}
                            title={cat.isActive ? 'Deactivate category' : 'Activate category'}
                            className="text-gray-400 hover:text-primary-700"
                          >
                            {cat.isActive ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                          </button>
                          {cat._count?.jobs === 0 && <button onClick={() => handleDelete(cat.id)} title="Delete unused category" className="text-gray-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}
