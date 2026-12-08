import React, { useState, useEffect } from 'react';
import { Users, Shield, UserX, UserCheck, Search } from 'lucide-react';
import { format } from 'date-fns';
import { apiClient } from '../../api/client';
import { Badge } from '../../components/common/Badge';

export const UserManagementPage: React.FC = () => {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const fetchUsers = () => {
    setLoading(true);
    const params: any = {};
    if (roleFilter) params.role = roleFilter;
    if (statusFilter) params.status = statusFilter;

    apiClient
      .get('/admin/users', { params })
      .then((res) => setUsers(res.data.users || []))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchUsers();
  }, [roleFilter, statusFilter]);

  const handleToggleStatus = async (userId: string, currentStatus: string) => {
    setActionLoadingId(userId);
    const newStatus = currentStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      await apiClient.patch(`/admin/users/${userId}/status`, { status: newStatus });
      fetchUsers();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update user status');
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">User Directory</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Manage system users, inspect roles, and enforce security suspensions.
        </p>
      </div>

      {/* Filter Controls */}
      <div className="flex flex-wrap gap-3 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-slate-50"
        >
          <option value="">All Roles</option>
          <option value="PATIENT">Patients</option>
          <option value="DOCTOR">Doctors</option>
          <option value="ADMIN">Admins</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-slate-50"
        >
          <option value="">All Account Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="SUSPENDED">Suspended</option>
        </select>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-6">User</th>
                <th className="py-3.5 px-6">Role</th>
                <th className="py-3.5 px-6">Account Status</th>
                <th className="py-3.5 px-6">Created On</th>
                <th className="py-3.5 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400">
                    Loading users...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400">
                    No users found matching filter.
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const displayName = u.patient?.name || u.doctor?.name || 'Administrator';
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/50">
                      <td className="py-4 px-6">
                        <div className="font-bold text-slate-900">{displayName}</div>
                        <div className="text-slate-400 text-[11px]">{u.email}</div>
                      </td>
                      <td className="py-4 px-6">
                        <Badge status={u.role} size="sm" />
                      </td>
                      <td className="py-4 px-6">
                        <Badge status={u.status} size="sm" />
                      </td>
                      <td className="py-4 px-6 text-slate-500">
                        {format(new Date(u.createdAt), 'MMM d, yyyy')}
                      </td>
                      <td className="py-4 px-6 text-right">
                        {u.role !== 'ADMIN' && (
                          <button
                            disabled={actionLoadingId === u.id}
                            onClick={() => handleToggleStatus(u.id, u.status)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                              u.status === 'ACTIVE'
                                ? 'border border-rose-200 text-rose-600 hover:bg-rose-50'
                                : 'border border-emerald-200 text-emerald-600 hover:bg-emerald-50'
                            }`}
                          >
                            {u.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
