import assert from 'node:assert/strict';
import { analyzeNetworkConfig } from '../src/utils/networkMath.js';

// 1. Valid /24 config
const ok24 = analyzeNetworkConfig({
  clientIp: '192.168.1.10',
  cidr: 24,
  gateway: '192.168.1.1',
  dnsIp: '8.8.8.8',
  extraPcEnabled: true
});
assert.equal(ok24.isIpConfigValid, true);
assert.equal(ok24.networkId, '192.168.1.0');
assert.equal(ok24.broadcastIp, '192.168.1.255');
assert.equal(ok24.usableHosts, 254);

// 2. Octet out of range (>255)
const badOctet = analyzeNetworkConfig({
  clientIp: '192.168.300.10',
  cidr: 24,
  gateway: '192.168.1.1',
  dnsIp: '8.8.8.8'
});
assert.equal(badOctet.isIpConfigValid, false);
assert.equal(badOctet.issues[0].code, 'INVALID_CLIENT_IP');

// 3. Broadcast IP assigned to client in /26
const badBroadcast = analyzeNetworkConfig({
  clientIp: '192.168.1.63',
  cidr: 26,
  gateway: '192.168.1.1',
  dnsIp: '8.8.8.8'
});
assert.equal(badBroadcast.isIpConfigValid, false);
assert.equal(badBroadcast.issues[0].code, 'CLIENT_IS_BROADCAST');

// 4. Different subnet in /26 (.70 is in 192.168.1.64/26, gateway .1 is in 192.168.1.0/26)
const badSub26 = analyzeNetworkConfig({
  clientIp: '192.168.1.70',
  cidr: 26,
  gateway: '192.168.1.1',
  dnsIp: '8.8.8.8'
});
assert.equal(badSub26.isIpConfigValid, false);
assert.equal(badSub26.sameSubnet, false);
assert.equal(badSub26.networkId, '192.168.1.64');
assert.equal(badSub26.issues[0].code, 'SUBNET_MISMATCH');

// 5. IP Conflict with PC-B (.15)
const conflictHost = analyzeNetworkConfig({
  clientIp: '192.168.1.15',
  cidr: 24,
  gateway: '192.168.1.1',
  dnsIp: '8.8.8.8',
  extraPcEnabled: true
});
assert.equal(conflictHost.isIpConfigValid, false);
assert.equal(conflictHost.issues[0].code, 'IP_CONFLICT_HOST');

console.log('IPv4 & Subnet Verifier Unit Tests: 5/5 PASS');
