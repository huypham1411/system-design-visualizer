export const CIDR_OPTIONS = [
  { cidr: 24, mask: '255.255.255.0', label: '/24 (255.255.255.0 · 254 hosts)' },
  { cidr: 26, mask: '255.255.255.192', label: '/26 (255.255.255.192 · 62 hosts)' },
  { cidr: 28, mask: '255.255.255.240', label: '/28 (255.255.255.240 · 14 hosts)' },
  { cidr: 16, mask: '255.255.0.0', label: '/16 (255.255.0.0 · 65,534 hosts)' }
];

export function validateIpv4Detailed(ip) {
  const raw = String(ip ?? '').trim();
  if (!raw) {
    return { valid: false, num: null, error: 'Địa chỉ IP đang để trống.' };
  }
  const parts = raw.split('.');
  if (parts.length !== 4) {
    return {
      valid: false,
      num: null,
      error: `IPv4 phải gồm đúng 4 octet cách nhau bằng dấu chấm (bạn đang nhập ${parts.length} phần: "${raw}").`
    };
  }
  let val = 0;
  for (let i = 0; i < 4; i++) {
    const p = parts[i];
    if (!/^\d{1,3}$/.test(p)) {
      return {
        valid: false,
        num: null,
        error: `Octet thứ ${i + 1} ("${p}") không phải số nguyên dương hợp lệ.`
      };
    }
    const n = Number(p);
    if (n < 0 || n > 255) {
      return {
        valid: false,
        num: null,
        error: `Octet thứ ${i + 1} có giá trị ${n} vượt quá giới hạn 0–255 của 1 byte (8-bit).`
      };
    }
    val = (val * 256) + n;
  }
  return { valid: true, num: val >>> 0, error: null };
}

export function numToIpv4(num) {
  return [
    (num >>> 24) & 255,
    (num >>> 16) & 255,
    (num >>> 8) & 255,
    num & 255
  ].join('.');
}

export function numToBinaryOctets(num) {
  return [
    ((num >>> 24) & 255).toString(2).padStart(8, '0'),
    ((num >>> 16) & 255).toString(2).padStart(8, '0'),
    ((num >>> 8) & 255).toString(2).padStart(8, '0'),
    (num & 255).toString(2).padStart(8, '0')
  ].join('.');
}

export function analyzeNetworkConfig({
  clientIp,
  cidr,
  gateway,
  dnsIp,
  extraPcEnabled = false,
  extraPcIp = '192.168.1.15',
  routerLanIp = '192.168.1.1'
}) {
  const maskObj = CIDR_OPTIONS.find(c => c.cidr === cidr) || CIDR_OPTIONS[0];
  const maskCheck = validateIpv4Detailed(maskObj.mask);
  const maskNum = maskCheck.num >>> 0;
  const invMask = (~maskNum) >>> 0;

  const clientCheck = validateIpv4Detailed(clientIp);
  const gwCheck = validateIpv4Detailed(gateway);
  const dnsCheck = validateIpv4Detailed(dnsIp);

  const hostBits = 32 - cidr;
  const totalAddresses = Math.pow(2, hostBits);
  const usableHosts = Math.max(0, totalAddresses - 2);

  // Block size on the interesting octet
  const interestingOctetIndex = Math.floor(cidr / 8);
  const maskOctets = maskObj.mask.split('.').map(Number);
  const interestingMaskOctet = interestingOctetIndex < 4 ? maskOctets[interestingOctetIndex] : 255;
  const blockSize = interestingOctetIndex < 4 ? 256 - interestingMaskOctet : 1;

  let networkNum = null;
  let broadcastNum = null;
  let firstHost = '-';
  let lastHost = '-';
  let gwNetworkNum = null;

  if (clientCheck.valid) {
    networkNum = (clientCheck.num & maskNum) >>> 0;
    broadcastNum = (networkNum | invMask) >>> 0;
    if (usableHosts > 0) {
      firstHost = numToIpv4((networkNum + 1) >>> 0);
      lastHost = numToIpv4((broadcastNum - 1) >>> 0);
    }
  }

  if (gwCheck.valid) {
    gwNetworkNum = (gwCheck.num & maskNum) >>> 0;
  }

  const networkId = networkNum !== null ? numToIpv4(networkNum) : 'Invalid';
  const broadcastIp = broadcastNum !== null ? numToIpv4(broadcastNum) : '-';
  const gwNetworkId = gwNetworkNum !== null ? numToIpv4(gwNetworkNum) : 'Invalid';
  const sameSubnet = networkNum !== null && gwNetworkNum !== null && networkNum === gwNetworkNum;

  const issues = [];

  if (!clientCheck.valid) {
    issues.push({
      code: 'INVALID_CLIENT_IP',
      title: 'Client IPv4 không hợp lệ',
      detail: clientCheck.error,
      fix: `Hãy nhập IP nằm trong khoảng Usable Host hợp lệ (ví dụ 192.168.1.10).`
    });
  } else {
    if (clientCheck.num === networkNum) {
      issues.push({
        code: 'CLIENT_IS_NETWORK_ID',
        title: 'Client IP trùng Địa chỉ Mạng (Network ID)',
        detail: `${clientIp} là Network ID của subnet ${networkId}/${cidr} (toàn bộ ${hostBits} bit phần Host đều bằng 0). Địa chỉ này chỉ dùng để định danh cả mạng con, không thể gán cho 1 máy trạm.`,
        fix: `Chọn IP trong dải Usable Host: ${firstHost} – ${lastHost}.`
      });
    } else if (clientCheck.num === broadcastNum) {
      issues.push({
        code: 'CLIENT_IS_BROADCAST',
        title: 'Client IP trùng Địa chỉ Broadcast',
        detail: `${clientIp} là Broadcast IP của subnet ${networkId}/${cidr} (toàn bộ ${hostBits} bit phần Host đều bằng 1). Gói tin gửi tới đây sẽ phát tới toàn mạng LAN nên không thể gán cho Client.`,
        fix: `Chọn IP trong dải Usable Host: ${firstHost} – ${lastHost}.`
      });
    }
  }

  if (!gwCheck.valid) {
    issues.push({
      code: 'INVALID_GATEWAY_IP',
      title: 'Gateway IPv4 không hợp lệ',
      detail: gwCheck.error,
      fix: `Đặt Default Gateway về ${routerLanIp}.`
    });
  } else if (clientCheck.valid && clientCheck.num === gwCheck.num) {
    issues.push({
      code: 'IP_CONFLICT_GATEWAY',
      title: 'Xung đột IP (Trùng với Default Gateway)',
      detail: `Client đang dùng cùng địa chỉ ${clientIp} với Router Gateway (${gateway}) -> xảy ra IP Conflict trên tầng L2 ARP.`,
      fix: `Đổi Client IP sang địa chỉ khác trong khoảng ${firstHost} – ${lastHost} (ví dụ 192.168.1.10).`
    });
  } else if (clientCheck.valid && extraPcEnabled && clientIp.trim() === extraPcIp) {
    issues.push({
      code: 'IP_CONFLICT_HOST',
      title: 'Xung đột IP (Trùng với Client PC-B)',
      detail: `Địa chỉ ${clientIp} đang được sử dụng bởi Client PC-B (${extraPcIp}) trong cùng mạng LAN -> xung đột bảng MAC/ARP.`,
      fix: `Chọn một IP trống khác (ví dụ 192.168.1.10 hoặc 192.168.1.20).`
    });
  }

  if (clientCheck.valid && gwCheck.valid && !sameSubnet) {
    issues.push({
      code: 'SUBNET_MISMATCH',
      title: 'ARP Fail: Client và Gateway khác Subnet',
      detail: `Áp dụng công thức (IP AND Mask /${cidr}): Client thuộc mạng ${networkId}/${cidr}, còn Gateway thuộc mạng ${gwNetworkId}/${cidr}. Vì khác Network ID, máy Client không thể gửi gói ARP tầng 2 tới Gateway!`,
      fix: `Với /${cidr} (bước nhảy ${blockSize}), để cùng mạng với Gateway ${gateway}, Client IP bắt buộc nằm trong dải ${numToIpv4((gwNetworkNum + 1) >>> 0)} – ${numToIpv4(((gwNetworkNum | invMask) - 1) >>> 0)}.`
    });
  } else if (gwCheck.valid && gateway.trim() !== routerLanIp) {
    issues.push({
      code: 'GATEWAY_NOT_FOUND',
      title: 'Không tồn tại thiết bị giữ IP Gateway này',
      detail: `Router thực tế trong sơ đồ đang cấu hình cổng LAN là ${routerLanIp}. Yêu cầu ARP tìm MAC của ${gateway} sẽ bị Timeout.`,
      fix: `Đổi Default Gateway về đúng IP cổng LAN của Router (${routerLanIp}).`
    });
  }

  if (!dnsCheck.valid) {
    issues.push({
      code: 'INVALID_DNS_IP',
      title: 'DNS Server IPv4 không hợp lệ',
      detail: dnsCheck.error,
      fix: 'Nhập địa chỉ DNS hợp lệ (ví dụ 8.8.8.8 hoặc 1.1.1.1).'
    });
  }

  return {
    cidr,
    mask: maskObj.mask,
    networkId,
    broadcastIp,
    firstHost,
    lastHost,
    usableHosts,
    totalAddresses,
    hostBits,
    blockSize,
    gwNetworkId,
    sameSubnet,
    validGateway: gwCheck.valid && gateway.trim() === routerLanIp,
    clientBinary: clientCheck.valid ? numToBinaryOctets(clientCheck.num) : '-',
    maskBinary: numToBinaryOctets(maskNum),
    networkBinary: networkNum !== null ? numToBinaryOctets(networkNum) : '-',
    broadcastBinary: broadcastNum !== null ? numToBinaryOctets(broadcastNum) : '-',
    issues,
    isIpConfigValid: issues.length === 0
  };
}
