import React, { useState } from 'react';
import { LockKeyhole } from 'lucide-react';
import { login } from '../services/api';
import type { SiteUser } from '../../shared/types';

interface LoginPageProps {
  onLogin: (user: SiteUser) => void;
}

export default function LoginPage({ onLogin }: LoginPageProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      onLogin(await login(username.trim(), password));
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : '登录失败');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white flex items-center justify-center px-4">
      <form onSubmit={handleSubmit} className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-gray-100 p-8">
        <div className="w-14 h-14 bg-[#165DFF]/10 rounded-2xl flex items-center justify-center mb-6">
          <LockKeyhole className="w-7 h-7 text-[#165DFF]" />
        </div>
        <h1 className="text-2xl font-bold text-gray-800 mb-2">登录采集工具</h1>
        <p className="text-gray-600 mb-6">请输入站点账号后继续使用。</p>
        <input
          value={username}
          onChange={event => setUsername(event.target.value)}
          placeholder="用户名"
          autoComplete="username"
          className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-[#165DFF] focus:outline-none mb-4"
        />
        <input
          type="password"
          value={password}
          onChange={event => setPassword(event.target.value)}
          placeholder="密码"
          autoComplete="current-password"
          className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-[#165DFF] focus:outline-none mb-4"
        />
        {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 mb-4">{error}</div>}
        <button
          disabled={submitting || !username.trim() || !password}
          className="w-full bg-gradient-to-r from-[#165DFF] to-[#FF7D00] text-white py-3 rounded-xl font-bold disabled:opacity-50"
        >
          {submitting ? '登录中...' : '登录'}
        </button>
      </form>
    </div>
  );
}
