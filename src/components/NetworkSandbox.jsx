import React, { useState } from 'react';
import {
  Wifi, Network, ShieldAlert, Cloud, Globe, Plus, Trash2,
  AlertTriangle, CheckCircle2, RotateCcw
} from 'lucide-react';
import IsometricCanvas from './IsometricCanvas';

function parseIpv4(ip) {
  const parts = String(ip || '').trim().split('.');
  if (parts.length !== 4) return null;
  let val = 0;
  for (const p of parts) {
    if (!/^\d{1,3}$/.test(p)) return null;
    const n = Number(p);
    if (n < 0 || n > 255) return null;
    val = (val * 256) + n;
  }
  return val >>> 0;
}

function numToIpv4(num) {
  return [
    (num >>> 24) & 255,
    (num >>> 16) & 255,
    (num >>> 8) & 255,
    num & 255
  ].join('.');
}

const CIDR_OPTIONS = [
  { cidr: 24, mask: '255.255.255.0', label: '/24 (255.255.255.0 · 254 hosts)' },
  { cidr: 26, mask: '255.255.255.192', label: '/26 (255.255.255.192 · 62 hosts)' },
  { cidr: 28, mask: '255.255.255.240', label: '/28 (255.255.255.240 · 14 hosts)' },
  { cidr: 16, mask: '255.255.0.0', label: '/16 (255.255.0.0 · 65,534 hosts)' }
];

export default function NetworkSandbox({ isDarkMode = true }) {
  // Custom devices within allowed topology rules
  const [devices, setDevices] = useState({
    extraPc: true,
    l2Switch: true,
    backupRouter: false,
    dnsServer: true,
    firewall: true
  });

  // Editable IP / Subnet configuration
  const [clientIp, setClientIp] = useState('192.168.1.10');
  const [cidr, setCidr] = useState(24);
  const [gateway, setGateway] = useState('192.168.1.1');
  const [dnsIp, setDnsIp] = useState('8.8.8.8');

  // Fault injection toggles
  const [faults, setFaults] = useState({
    dnsDown: false,
    block443: false,
    wanDown: false
  });

  const maskObj = CIDR_OPTIONS.find(c => c.cidr === cidr) || CIDR_OPTIONS[0];
  const maskNum = parseIpv4(maskObj.mask) >>> 0;
  const ipNum = parseIpv4(clientIp);
  const gwNum = parseIpv4(gateway);

  const networkId = ipNum !== null ? numToIpv4((ipNum & maskNum) >>> 0) : 'Invalid IP';
  const broadcastIp = ipNum !== null ? numToIpv4(((ipNum & maskNum) | (~maskNum >>> 0)) >>> 0) : '-';
  const usableHosts = Math.max(0, Math.pow(2, 32 - cidr) - 2);

  const sameSubnet =
    ipNum !== null &&
    gwNum !== null &&
    (((ipNum & maskNum) >>> 0) === ((gwNum & maskNum) >>> 0));

  const validGateway = gateway.trim() === '192.168.1.1';

  // Evaluate live network path status
  let status = 'CONNECTED (200 OK)';
  let statusLevel = 'ok';
  let diagnosis = `Client ${clientIp}/${cidr} cùng subnet với Gateway ${gateway}. NAT -> DNS (${dnsIp}) -> Firewall :443 -> Web Server thông suốt!`;

  if (ipNum === null) {
    status = 'INVALID CLIENT IPv4';
    statusLevel = 'error';
    diagnosis = `Địa chỉ IPv4 "${clientIp}" sai định dạng (cần 4 octet từ 0-255, vd 192.168.1.10).`;
  } else if (!sameSubnet) {
    status = 'ARP FAIL: KHÁC SUBNET';
    statusLevel = 'error';
    diagnosis = `Với /${cidr} (${maskObj.mask}), Client (${networkId}) KHÔNG cùng mạng LAN với Gateway ${gateway}. Gói ARP tìm MAC Gateway thất bại!`;
  } else if (!validGateway) {
    status = 'GATEWAY UNREACHABLE';
    statusLevel = 'error';
    diagnosis = `Router LAN thực tế đang giữ IP 192.168.1.1, không có thiết bị nào mang IP Gateway ${gateway}.`;
  } else if (faults.wanDown && !devices.backupRouter) {
    status = 'WAN DISCONNECTED';
    statusLevel = 'error';
    diagnosis = 'Cổng WAN của Router chính bị đứt! Mẹo: hãy bật thêm "Backup Router (HA)" bên trái để dự phòng tự động chuyển tuyến (Failover).';
  } else if (!devices.dnsServer || faults.dnsDown) {
    status = 'DNS TIMEOUT (UDP 53)';
    statusLevel = 'error';
    diagnosis = 'Không có DNS Resolver phản hồi để phân giải tên miền sang IP 93.184.216.34.';
  } else if (devices.firewall && faults.block443) {
    status = 'FIREWALL BLOCKED :443';
    statusLevel = 'error';
    diagnosis = 'Edge Firewall đang chặn cổng TCP 443 (HTTPS) -> Gửi TCP RST về Client!';
  } else if (faults.wanDown && devices.backupRouter) {
    status = 'FAILOVER ACTIVE (200 OK)';
    statusLevel = 'warn';
    diagnosis = 'Router chính đứt WAN, nhưng Backup Router (VRRP/HA) đã tự động tiếp quản định tuyến ra Internet thành công!';
  }

  // Build Isometric nodes & traffic dynamically
  const nodes = [
    {
      id: 'pc1',
      name: 'Client PC-A',
      type: 'client',
      x: 0,
      y: 200,
      status: statusLevel === 'error' && (!sameSubnet || ipNum === null) ? 'overheat' : 'active',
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
      status: 'active',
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
    status: faults.wanDown ? 'overheat' : 'active',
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
      status: faults.dnsDown ? 'overheat' : 'active',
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
    name: 'Web Server',
    type: 'app',
    x: 490,
    y: 130,
    status: statusLevel === 'error' ? 'idle' : 'active',
    desc: '93.184.216.34:443'
  });

  // Build traffic links based on live topology
  const traffic = [];
  const activeRouterId = faults.wanDown && devices.backupRouter ? 'router2' : 'router';

  if (devices.l2Switch) {
    traffic.push({
      from: 'pc1',
      to: 'sw',
      label: sameSubnet ? 'L2 Ethernet' : 'ARP FAIL!',
      active: true,
      color: sameSubnet ? '#38bdf8' : '#ef4444'
    });
    if (devices.extraPc) {
      traffic.push({ from: 'pc2', to: 'sw', label: 'LAN Link', active: true, color: '#38bdf8' });
    }
    if (sameSubnet && validGateway) {
      traffic.push({
        from: 'sw',
        to: activeRouterId,
        label: `GW ${gateway}`,
        active: true,
        color: '#a855f7'
      });
    }
  } else if (sameSubnet && validGateway) {
    traffic.push({
      from: 'pc1',
      to: activeRouterId,
      label: 'Direct LAN -> NAT',
      active: true,
      color: '#a855f7'
    });
  }

  const wanOk = !faults.wanDown || devices.backupRouter;
  if (sameSubnet && validGateway && wanOk) {
    if (devices.dnsServer) {
      traffic.push({
        from: activeRouterId,
        to: 'dns',
        label: faults.dnsDown ? 'DNS Timeout' : 'UDP 53 Query',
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
          traffic.push({
            from: 'fw',
            to: 'web',
            label: 'HTTPS 200 OK',
            active: true,
            color: '#10b981'
          });
        }
      } else {
        traffic.push({
          from: activeRouterId,
          to: 'web',
          label: 'Direct HTTPS (No FW)',
          active: true,
          color: '#10b981'
        });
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
            Custom Mạng & Chia Subnet
          </h3>
          <button
            onClick={() => {
              setClientIp('192.168.1.10');
              setCidr(24);
              setGateway('192.168.1.1');
              setDnsIp('8.8.8.8');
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
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#090e1a] border border-slate-700 text-xs font-mono text-white"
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
          <div>
            <label className="text-[10px] text-slate-400 block mb-1">Subnet Mask (CIDR)</label>
            <select
              value={cidr}
              onChange={e => setCidr(Number(e.target.value))}
              className="w-full px-2.5 py-1.5 rounded-lg bg-[#090e1a] border border-slate-700 text-xs font-mono text-white"
            >
              {CIDR_OPTIONS.map(opt => (
                <option key={opt.cidr} value={opt.cidr}>{opt.label}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-1.5 pt-1 text-[10px] font-mono">
            <div className="p-1.5 rounded bg-slate-800/80">
              <span className="text-slate-400 block">Network ID</span>
              <span className="text-cyan-300 font-bold">{networkId}</span>
            </div>
            <div className="p-1.5 rounded bg-slate-800/80">
              <span className="text-slate-400 block">Broadcast</span>
              <span className="text-amber-300 font-bold">{broadcastIp}</span>
            </div>
            <div className="p-1.5 rounded bg-slate-800/80">
              <span className="text-slate-400 block">Usable</span>
              <span className="text-emerald-300 font-bold">{usableHosts}</span>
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
            { k: 'backupRouter', label: 'Backup Router (HA Failover)', icon: Wifi },
            { k: 'dnsServer', label: 'DNS Resolver (8.8.8.8)', icon: Cloud },
            { k: 'firewall', label: 'Edge Firewall (:443)', icon: ShieldAlert }
          ].map(item => {
            const Icon = item.icon;
            const on = devices[item.k];
            return (
              <button
                key={item.k}
                onClick={() => toggleDev(item.k)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border text-xs transition ${
                  on
                    ? 'bg-purple-500/15 border-purple-500/40 text-purple-100'
                    : 'bg-slate-900/40 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
              >
                <span className="flex items-center gap-2 font-medium">
                  <Icon className="w-3.5 h-3.5 text-purple-400" />
                  {item.label}
                </span>
                <span className="text-[10px] font-mono flex items-center gap-1">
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

      {/* Right 2 Columns: Live Isometric Canvas + Diagnosis Banner */}
      <div className="lg:col-span-2 space-y-4">
        <IsometricCanvas
          nodes={nodes}
          traffic={traffic}
          metrics={{
            subnet: `${networkId}/${cidr}`,
            devices: `${nodes.length} nodes`,
            nat: devices.backupRouter && faults.wanDown ? 'HA Failover' : 'PAT Active',
            status
          }}
          isDarkMode={isDarkMode}
          heroVisual="/visuals/hero-network-topology.png"
        />

        <div className={`p-4 rounded-2xl border flex items-start gap-3 ${
          statusLevel === 'error'
            ? 'bg-rose-500/10 border-rose-500/40 text-rose-200'
            : statusLevel === 'warn'
              ? 'bg-amber-500/10 border-amber-500/40 text-amber-200'
              : 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200'
        }`}>
          {statusLevel === 'error' ? (
            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          )}
          <div className="space-y-1">
            <div className="text-xs font-mono font-bold uppercase tracking-wider">{status}</div>
            <p className="text-xs leading-relaxed opacity-95">{diagnosis}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
