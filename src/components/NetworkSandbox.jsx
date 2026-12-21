import React, { useState } from 'react';
import {
  Wifi, Network, ShieldAlert, Cloud, Globe, Plus, Trash2,
  AlertTriangle, CheckCircle2, RotateCcw, BookOpen, ChevronDown, ChevronUp
} from 'lucide-react';
import IsometricCanvas from './IsometricCanvas';
import MathText from './MathText';
import { analyzeNetworkConfig, CIDR_OPTIONS } from '../utils/networkMath';

export default function NetworkSandbox({ isDarkMode = true }) {
  const [devices, setDevices] = useState({
    extraPc: true,
    l2Switch: true,
    backupRouter: false,
    dnsServer: true,
    firewall: true
  });

  const [clientIp, setClientIp] = useState('192.168.1.10');
  const [cidr, setCidr] = useState(24);
  const [gateway, setGateway] = useState('192.168.1.1');
  const [dnsIp, setDnsIp] = useState('8.8.8.8');
  const [targetDomain, setTargetDomain] = useState('api.example.com');
  const [serverIp, setServerIp] = useState('93.184.216.34');
  const [showFormulas, setShowFormulas] = useState(true);

  const [faults, setFaults] = useState({
    dnsDown: false,
    block443: false,
    wanDown: false
  });

  const analysis = analyzeNetworkConfig({
    clientIp,
    cidr,
    gateway,
    dnsIp,
    extraPcEnabled: devices.extraPc
  });

  const primaryIpIssue = analysis.issues[0] || null;

  const domainValid = /^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+$/.test(targetDomain.trim());
  const serverIpValid = /^((25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(25[0-5]|2[0-4]\d|[01]?\d\d?)$/.test(serverIp.trim());

  // Evaluate live end-to-end status
  let status = 'CONNECTED (200 OK)';
  let statusLevel = 'ok';
  let diagnosis = `Client ${clientIp}/${cidr} (dải hợp lệ ${analysis.firstHost} – ${analysis.lastHost}) cùng subnet ${analysis.networkId}/${cidr} với Gateway ${gateway}. DNS (${dnsIp}) phân giải ${targetDomain} -> ${serverIp} -> Firewall :443 -> Web Server thông suốt!`;
  let suggestedFix = null;

  if (primaryIpIssue) {
    status = primaryIpIssue.title.toUpperCase();
    statusLevel = 'error';
    diagnosis = primaryIpIssue.detail;
    suggestedFix = primaryIpIssue.fix;
  } else if (!domainValid) {
    status = 'INVALID TARGET DOMAIN';
    statusLevel = 'error';
    diagnosis = `Tên miền "${targetDomain}" không đúng chuẩn DNS (ví dụ đúng: api.example.com, shop.mybrand.vn).`;
    suggestedFix = 'Nhập tên miền có ít nhất 1 dấu chấm và không chứa khoảng trắng.';
  } else if (!serverIpValid) {
    status = 'INVALID SERVER IPv4';
    statusLevel = 'error';
    diagnosis = `Địa chỉ IP đích của Web Server ("${serverIp}") không phải IPv4 hợp lệ (4 octet từ 0–255).`;
    suggestedFix = 'Nhập IPv4 hợp lệ cho Web Server (ví dụ 93.184.216.34).';
  } else if (faults.wanDown && !devices.backupRouter) {
    status = 'WAN DISCONNECTED';
    statusLevel = 'error';
    diagnosis = 'Cổng WAN của Router chính bị đứt! Không thể đẩy gói tin ra Internet.';
    suggestedFix = 'Bật thêm "Backup Router (HA Failover)" bên trái để tự động chuyển tuyến dự phòng.';
  } else if (!devices.dnsServer || faults.dnsDown) {
    status = 'DNS TIMEOUT (UDP 53)';
    statusLevel = 'error';
    diagnosis = `Không có DNS Resolver phản hồi truy vấn UDP 53 nên không phân giải được tên miền ${targetDomain} sang IP ${serverIp}.`;
    suggestedFix = 'Bật lại DNS Resolver hoặc tắt sự cố "Tắt DNS".';
  } else if (devices.firewall && faults.block443) {
    status = 'FIREWALL BLOCKED :443';
    statusLevel = 'error';
    diagnosis = 'Edge Firewall đang kích hoạt luật DENY trên cổng TCP 443 (HTTPS) -> Trả về TCP RST / DROP gói SYN.';
    suggestedFix = 'Mở lại Port 443 trên Firewall để hoàn tất TCP 3-Way Handshake.';
  } else if (faults.wanDown && devices.backupRouter) {
    status = 'FAILOVER ACTIVE (200 OK)';
    statusLevel = 'warn';
    diagnosis = 'Router chính đứt WAN, nhưng Backup Router (VRRP/HA) đã tự động tiếp quản định tuyến ra Internet thành công!';
  }

  const lanReachable = analysis.isIpConfigValid;
  const activeRouterId = faults.wanDown && devices.backupRouter ? 'router2' : 'router';

  // Build Isometric nodes
  const nodes = [
    {
      id: 'pc1',
      name: 'Client PC-A',
      type: 'client',
      x: 0,
      y: 200,
      status: !lanReachable ? 'overheat' : 'active',
      desc: `${clientIp}/${cidr}`
    }
  ];

  if (devices.extraPc) {
    nodes.push({
      id: 'pc2',
      name: 'Client PC-B',
      type: 'client',
      x: 110,
      y: 310,
      status: primaryIpIssue?.code === 'IP_CONFLICT_HOST' ? 'overheat' : 'active',
      desc: `192.168.1.15/${cidr}`
    });
  }

  if (devices.l2Switch) {
    nodes.push({
      id: 'sw',
      name: 'L2 Switch',
      type: 'switch',
      x: 140,
      y: 190,
      status: 'active',
      desc: 'VLAN 10 · MAC Table'
    });
  }

  nodes.push({
    id: 'router',
    name: 'Core Router / NAT',
    type: 'router',
    x: 260,
    y: 170,
    status: faults.wanDown || primaryIpIssue?.code === 'IP_CONFLICT_GATEWAY' ? 'overheat' : 'active',
    desc: faults.wanDown ? 'WAN DOWN!' : 'GW 192.168.1.1'
  });

  if (devices.backupRouter) {
    nodes.push({
      id: 'router2',
      name: 'Backup Router (HA)',
      type: 'router',
      x: 260,
      y: 290,
      status: faults.wanDown ? 'active' : 'idle',
      desc: faults.wanDown ? 'FAILOVER ACTIVE' : 'Standby VRRP'
    });
  }

  if (devices.dnsServer) {
    nodes.push({
      id: 'dns',
      name: 'DNS Resolver',
      type: 'dns',
      x: 340,
      y: 50,
      status: faults.dnsDown || primaryIpIssue?.code === 'INVALID_DNS_IP' ? 'overheat' : 'active',
      desc: faults.dnsDown ? 'OFFLINE' : dnsIp
    });
  }

  if (devices.firewall) {
    nodes.push({
      id: 'fw',
      name: 'Edge Firewall',
      type: 'firewall',
      x: 390,
      y: 170,
      status: faults.block443 ? 'overheat' : 'active',
      desc: faults.block443 ? 'DENY TCP :443' : 'ALLOW :443'
    });
  }

  nodes.push({
    id: 'web',
    name: domainValid ? targetDomain : 'Web Server',
    type: 'app',
    x: 490,
    y: 130,
    status: statusLevel === 'error' ? 'idle' : 'active',
    desc: `${serverIp}:443`
  });

  // Build traffic links
  const traffic = [];
  if (devices.l2Switch) {
    traffic.push({
      from: 'pc1',
      to: 'sw',
      label: lanReachable ? 'L2 Ethernet' : 'IP / ARP ERROR!',
      active: true,
      color: lanReachable ? '#38bdf8' : '#ef4444'
    });
    if (devices.extraPc) {
      traffic.push({
        from: 'pc2',
        to: 'sw',
        label: primaryIpIssue?.code === 'IP_CONFLICT_HOST' ? 'IP CONFLICT!' : 'LAN Link',
        active: true,
        color: primaryIpIssue?.code === 'IP_CONFLICT_HOST' ? '#ef4444' : '#38bdf8'
      });
    }
    if (lanReachable) {
      traffic.push({ from: 'sw', to: activeRouterId, label: `GW ${gateway}`, active: true, color: '#a855f7' });
    }
  } else if (lanReachable) {
    traffic.push({ from: 'pc1', to: activeRouterId, label: 'Direct LAN -> NAT', active: true, color: '#a855f7' });
  }

  const wanOk = !faults.wanDown || devices.backupRouter;
  if (lanReachable && wanOk) {
    if (devices.dnsServer) {
      traffic.push({
        from: activeRouterId,
        to: 'dns',
        label: faults.dnsDown ? 'DNS Timeout' : `A? ${targetDomain}`,
        active: true,
        color: faults.dnsDown ? '#ef4444' : '#facc15'
      });
    }
    if (devices.dnsServer && !faults.dnsDown) {
      if (devices.firewall) {
        traffic.push({
          from: activeRouterId,
          to: 'fw',
          label: faults.block443 ? 'BLOCKED :443' : 'TCP SYN :443',
          active: true,
          color: faults.block443 ? '#ef4444' : '#f97316'
        });
        if (!faults.block443) {
          traffic.push({ from: 'fw', to: 'web', label: 'HTTPS 200 OK', active: true, color: '#10b981' });
        }
      } else {
        traffic.push({ from: activeRouterId, to: 'web', label: 'Direct HTTPS (No FW)', active: true, color: '#10b981' });
      }
    }
  }

  const toggleDev = (k) => setDevices(prev => ({ ...prev, [k]: !prev[k] }));
  const toggleFault = (k) => setFaults(prev => ({ ...prev, [k]: !prev[k] }));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left Column: Custom Topology & IP/Subnet Controls */}
      <div className={`p-5 rounded-2xl border space-y-5 ${
        isDarkMode ? 'bg-[#121722] border-[#1f293d]' : 'bg-white border-slate-200 shadow-sm'
      }`}>
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-sm text-white flex items-center gap-2">
            <Network className="w-4 h-4 text-purple-400" />
            Custom Mạng & Verify IP/Subnet
          </h3>
          <button
            onClick={() => {
              setClientIp('192.168.1.10');
              setCidr(24);
              setGateway('192.168.1.1');
              setDnsIp('8.8.8.8');
              setTargetDomain('api.example.com');
              setServerIp('93.184.216.34');
              setFaults({ dnsDown: false, block443: false, wanDown: false });
              setDevices({ extraPc: true, l2Switch: true, backupRouter: false, dnsServer: true, firewall: true });
            }}
            className="text-[11px] font-mono text-slate-400 hover:text-cyan-400 flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" /> Reset
          </button>
        </div>

        {/* IP & Subnetting Editor */}
        <div className="space-y-2.5 p-3 rounded-xl bg-slate-900/70 border border-slate-800">
          <p className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 font-bold">
            1. Thiết đặt & Chia thử IP / Subnet
          </p>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-slate-400 block mb-1">Client IP</label>
              <input
                value={clientIp}
                onChange={e => setClientIp(e.target.value)}
                className={`w-full px-2.5 py-1.5 rounded-lg bg-[#090e1a] border text-xs font-mono text-white ${
                  primaryIpIssue ? 'border-rose-500/70' : 'border-slate-700'
                }`}
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-400 block mb-1">Gateway IP</label>
              <input
                value={gateway}
                onChange={e => setGateway(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#090e1a] border border-slate-700 text-xs font-mono text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-slate-400 block mb-1">Subnet Mask (CIDR)</label>
              <select
                value={cidr}
                onChange={e => setCidr(Number(e.target.value))}
                className="w-full px-2 py-1.5 rounded-lg bg-[#090e1a] border border-slate-700 text-[11px] font-mono text-white"
              >
                {CIDR_OPTIONS.map(opt => (
                  <option key={opt.cidr} value={opt.cidr}>/{opt.cidr} ({opt.mask})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[10px] text-slate-400 block mb-1">DNS Server</label>
              <input
                value={dnsIp}
                onChange={e => setDnsIp(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#090e1a] border border-slate-700 text-xs font-mono text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-slate-400 block mb-1">Target Domain</label>
              <input
                value={targetDomain}
                onChange={e => setTargetDomain(e.target.value)}
                className={`w-full px-2.5 py-1.5 rounded-lg bg-[#090e1a] border text-xs font-mono text-white ${
                  !domainValid ? 'border-rose-500/70' : 'border-slate-700'
                }`}
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-400 block mb-1">Web Server IP</label>
              <input
                value={serverIp}
                onChange={e => setServerIp(e.target.value)}
                className={`w-full px-2.5 py-1.5 rounded-lg bg-[#090e1a] border text-xs font-mono text-white ${
                  !serverIpValid ? 'border-rose-500/70' : 'border-slate-700'
                }`}
              />
            </div>
          </div>

          {/* Quick Bad-IP Test Presets so user can test Verifier immediately */}
          <div className="flex flex-wrap gap-1 pt-0.5">
            <button
              type="button"
              onClick={() => { setCidr(26); setClientIp('192.168.1.70'); }}
              className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700"
            >
              Thử lỗi /26 (.70)
            </button>
            <button
              type="button"
              onClick={() => { setCidr(26); setClientIp('192.168.1.63'); }}
              className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-rose-300 border border-slate-700"
            >
              Thử lỗi Broadcast (.63)
            </button>
            <button
              type="button"
              onClick={() => { setCidr(24); setClientIp('192.168.1.15'); }}
              className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-purple-300 border border-slate-700"
            >
              Thử trùng IP PC-B
            </button>
          </div>

          {/* Computed Subnet Summary */}
          <div className="grid grid-cols-2 gap-1.5 pt-1 text-[10px] font-mono">
            <div className="p-1.5 rounded bg-slate-800/80">
              <span className="text-slate-400 block text-[9px]">Network ID</span>
              <span className="text-cyan-300 font-bold">{analysis.networkId}/{cidr}</span>
            </div>
            <div className="p-1.5 rounded bg-slate-800/80">
              <span className="text-slate-400 block text-[9px]">Broadcast IP</span>
              <span className="text-amber-300 font-bold">{analysis.broadcastIp}</span>
            </div>
            <div className="p-1.5 rounded bg-slate-800/80 col-span-2 flex justify-between items-center">
              <div>
                <span className="text-slate-400 block text-[9px]">Dải Usable Host ({analysis.usableHosts} IPs)</span>
                <span className="text-emerald-300 font-bold">{analysis.firstHost} → {analysis.lastHost}</span>
              </div>
              <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-900 text-slate-300">
                Bước nhảy: {analysis.blockSize}
              </span>
            </div>
          </div>
        </div>

        {/* Add / Remove Allowed Devices */}
        <div className="space-y-2">
          <p className="text-[10px] font-mono uppercase tracking-wider text-purple-400 font-bold">
            2. Thêm / Gỡ thiết bị trong sơ đồ
          </p>
          {[
            { k: 'l2Switch', label: 'L2 Switch (VLAN LAN)', icon: Network },
            { k: 'extraPc', label: 'Client PC-B (.15)', icon: Globe },
            { k: 'backupRouter', label: 'Backup Router (HA)', icon: Wifi },
            { k: 'dnsServer', label: 'DNS Resolver (8.8.8.8)', icon: Cloud },
            { k: 'firewall', label: 'Edge Firewall (:443)', icon: ShieldAlert }
          ].map(item => {
            const Icon = item.icon;
            const on = devices[item.k];
            return (
              <button
                key={item.k}
                onClick={() => toggleDev(item.k)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs transition ${
                  on
                    ? 'bg-purple-500/15 border-purple-500/40 text-purple-100'
                    : 'bg-slate-900/40 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <span className="flex items-center gap-2 font-medium truncate">
                  <Icon className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                <span className="text-[10px] font-mono flex items-center gap-1 shrink-0 whitespace-nowrap">
                  {on ? <><Trash2 className="w-3 h-3 text-rose-400" /> Đang nối</> : <><Plus className="w-3 h-3 text-emerald-400" /> Thêm</>}
                </span>
              </button>
            );
          })}
        </div>

        {/* Fault Injection */}
        <div className="space-y-2">
          <p className="text-[10px] font-mono uppercase tracking-wider text-rose-400 font-bold">
            3. Giả lập sự cố (Debug)
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { k: 'wanDown', label: 'Đứt WAN' },
              { k: 'dnsDown', label: 'Tắt DNS' },
              { k: 'block443', label: 'Chặn :443' }
            ].map(f => (
              <button
                key={f.k}
                onClick={() => toggleFault(f.k)}
                className={`px-2 py-2 rounded-xl border text-[11px] font-mono font-bold transition ${
                  faults[f.k]
                    ? 'bg-rose-500/20 border-rose-500 text-rose-300'
                    : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-600'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right 2 Columns: Live Isometric Canvas + Verifier Diagnosis + Subnet Formulas */}
      <div className="lg:col-span-2 space-y-4">
        <IsometricCanvas
          nodes={nodes}
          traffic={traffic}
          metrics={{
            subnet: `${analysis.networkId}/${cidr}`,
            devices: `${nodes.length} nodes`,
            verify: analysis.isIpConfigValid ? 'IP VALID' : 'IP ERROR',
            status
          }}
          isDarkMode={isDarkMode}
          heroVisual="/visuals/hero-network-topology.png"
        />

        {/* Detailed IP Verification & Diagnosis Banner */}
        <div className={`p-4 rounded-2xl border flex items-start gap-3 ${
          statusLevel === 'error'
            ? 'bg-rose-500/10 border-rose-500/40 text-rose-100'
            : statusLevel === 'warn'
              ? 'bg-amber-500/10 border-amber-500/40 text-amber-100'
              : 'bg-emerald-500/10 border-emerald-500/40 text-emerald-100'
        }`}>
          {statusLevel === 'error' ? (
            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          )}
          <div className="space-y-1.5 flex-1">
            <div className="text-xs font-mono font-bold uppercase tracking-wider">{status}</div>
            <p className="text-xs leading-relaxed opacity-95">{diagnosis}</p>
            {suggestedFix && (
              <div className="text-xs font-mono bg-black/25 border border-white/10 rounded-lg px-3 py-1.5 text-amber-200">
                💡 Cách sửa đúng: {suggestedFix}
              </div>
            )}
          </div>
        </div>

        {/* Bitwise Verification & Core Subnetting Formulas Cheat Sheet */}
        <div className={`rounded-2xl border overflow-hidden ${
          isDarkMode ? 'bg-[#121722] border-[#1f293d]' : 'bg-white border-slate-200'
        }`}>
          <button
            type="button"
            onClick={() => setShowFormulas(s => !s)}
            className="w-full px-4 py-3 flex items-center justify-between text-xs font-mono font-bold text-cyan-300 hover:bg-slate-800/40 transition"
          >
            <span className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-cyan-400" />
              Kiểm chứng Nhị phân (Bitwise AND) & 4 Công thức Chia Subnet cần nhớ
            </span>
            {showFormulas ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showFormulas && (
            <div className="px-4 pb-4 pt-1 space-y-3 border-t border-slate-800/80">
              {/* Live 32-bit Bitwise Table */}
              <div className="p-3 rounded-xl bg-[#090e1a] border border-slate-800 font-mono text-[11px] space-y-1 overflow-x-auto">
                <div className="flex justify-between gap-4">
                  <span className="text-slate-400">Client IP ({clientIp}):</span>
                  <span className="text-sky-300">{analysis.clientBinary}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-400">Subnet Mask (/{cidr} · {analysis.mask}):</span>
                  <span className="text-purple-300">{analysis.maskBinary}</span>
                </div>
                <div className="border-t border-slate-800 my-1" />
                <div className="flex justify-between gap-4">
                  <span className="text-cyan-300 font-bold">Network ID = IP AND Mask ({analysis.networkId}):</span>
                  <span className="text-cyan-300 font-bold">{analysis.networkBinary}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-amber-300">Broadcast = NetID OR (~Mask) ({analysis.broadcastIp}):</span>
                  <span className="text-amber-300">{analysis.broadcastBinary}</span>
                </div>
              </div>

              {/* 4 Core Formulas */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
                <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800">
                  <div className="font-mono font-bold text-cyan-300 mb-0.5">1. Network ID (Định danh mạng)</div>
                  <div className="text-slate-300"><code>Network ID = IP AND Subnet Mask</code>. Hai máy cùng mạng LAN khi và chỉ khi có <strong>cùng Network ID</strong>.</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800">
                  <div className="font-mono font-bold text-emerald-300 mb-0.5">2. Số Host khả dụng (Usable Hosts)</div>
                  <div className="text-slate-300">
                    <MathText text={`$2^{32 - \\text{CIDR}} - 2 = 2^{${analysis.hostBits}} - 2 = ${analysis.usableHosts}$ (trừ 1 Network ID & 1 Broadcast).`} />
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800">
                  <div className="font-mono font-bold text-amber-300 mb-0.5">3. Bước nhảy Subnet (Block Size)</div>
                  <div className="text-slate-300"><code>256 - Octet Mask</code> = <strong>{analysis.blockSize}</strong>. VD ở <code>/26</code> (.192): các mạng con chia theo bước 64 (<code>.0, .64, .128, .192</code>).</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800">
                  <div className="font-mono font-bold text-rose-300 mb-0.5">4. Quy tắc gán IP hợp lệ</div>
                  <div className="text-slate-300">IP máy trạm phải nằm trong <code>[NetID + 1 .. Broadcast - 1]</code>, không trùng Gateway và không trùng máy khác trên LAN.</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
