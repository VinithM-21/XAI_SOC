import numpy as np
from collections import defaultdict
from datetime import datetime
from typing import Dict, List
import time

class FlowFeatureExtractor:
    def __init__(self):
        self.flows = defaultdict(lambda: {
            'start_time': None,
            'end_time': None,
            'fwd_packets': 0,
            'bwd_packets': 0,
            'fwd_bytes': 0,
            'bwd_bytes': 0,
            'fwd_packet_lengths': [],
            'bwd_packet_lengths': [],
            'fwd_iats': [],
            'bwd_iats': [],
            'last_fwd_time': None,
            'last_bwd_time': None,
            'flags': set(),
            'protocol': None
        })

    def get_flow_key(self, packet_info: Dict) -> str:
        src_ip = packet_info.get('src_ip', '0.0.0.0')
        dst_ip = packet_info.get('dst_ip', '0.0.0.0')
        src_port = packet_info.get('src_port', 0)
        dst_port = packet_info.get('dst_port', 0)
        protocol = packet_info.get('protocol', 'TCP')

        return f"{src_ip}:{src_port}-{dst_ip}:{dst_port}-{protocol}"

    def update_flow(self, packet_info: Dict) -> str:
        flow_key = self.get_flow_key(packet_info)
        flow = self.flows[flow_key]

        timestamp = packet_info.get('timestamp', time.time())
        packet_length = packet_info.get('length', 0)
        direction = packet_info.get('direction', 'fwd')

        if flow['start_time'] is None:
            flow['start_time'] = timestamp
            flow['protocol'] = packet_info.get('protocol', 'TCP')

        flow['end_time'] = timestamp

        if direction == 'fwd':
            flow['fwd_packets'] += 1
            flow['fwd_bytes'] += packet_length
            flow['fwd_packet_lengths'].append(packet_length)

            if flow['last_fwd_time'] is not None:
                iat = (timestamp - flow['last_fwd_time']) * 1000
                flow['fwd_iats'].append(iat)
            flow['last_fwd_time'] = timestamp
        else:
            flow['bwd_packets'] += 1
            flow['bwd_bytes'] += packet_length
            flow['bwd_packet_lengths'].append(packet_length)

            if flow['last_bwd_time'] is not None:
                iat = (timestamp - flow['last_bwd_time']) * 1000
                flow['bwd_iats'].append(iat)
            flow['last_bwd_time'] = timestamp

        if 'flags' in packet_info:
            flow['flags'].update(packet_info['flags'])

        return flow_key

    def extract_features(self, flow_key: str) -> Dict:
        flow = self.flows[flow_key]

        duration = (flow['end_time'] - flow['start_time']) if flow['end_time'] and flow['start_time'] else 0.001

        total_packets = flow['fwd_packets'] + flow['bwd_packets']
        total_bytes = flow['fwd_bytes'] + flow['bwd_bytes']

        features = {
            'flow_duration': duration,
            'total_fwd_packets': flow['fwd_packets'],
            'total_bwd_packets': flow['bwd_packets'],
            'flow_bytes_per_sec': total_bytes / duration if duration > 0 else 0,
            'flow_packets_per_sec': total_packets / duration if duration > 0 else 0,
            'fwd_packet_length_mean': np.mean(flow['fwd_packet_lengths']) if flow['fwd_packet_lengths'] else 0,
            'bwd_packet_length_mean': np.mean(flow['bwd_packet_lengths']) if flow['bwd_packet_lengths'] else 0,
            'flow_iat_mean': np.mean(flow['fwd_iats'] + flow['bwd_iats']) if (flow['fwd_iats'] or flow['bwd_iats']) else 0,
            'fwd_iat_mean': np.mean(flow['fwd_iats']) if flow['fwd_iats'] else 0,
            'bwd_iat_mean': np.mean(flow['bwd_iats']) if flow['bwd_iats'] else 0,
            'active_mean': duration / 2 if duration > 0 else 0,
            'idle_mean': duration / 2 if duration > 0 else 0,
        }

        return features

    def get_all_features(self) -> List[Dict]:
        all_features = []
        for flow_key in list(self.flows.keys()):
            features = self.extract_features(flow_key)
            features['flow_key'] = flow_key
            all_features.append(features)
        return all_features

    def clear_old_flows(self, max_age: float = 60.0):
        current_time = time.time()
        to_remove = []

        for flow_key, flow in self.flows.items():
            if flow['end_time'] and (current_time - flow['end_time']) > max_age:
                to_remove.append(flow_key)

        for flow_key in to_remove:
            del self.flows[flow_key]

        return len(to_remove)

def extract_packet_info_from_scapy(packet) -> Dict:
    try:
        packet_info = {
            'timestamp': time.time(),
            'length': len(packet),
            'protocol': 'Unknown',
            'src_ip': '0.0.0.0',
            'dst_ip': '0.0.0.0',
            'src_port': 0,
            'dst_port': 0,
            'direction': 'fwd',
            'flags': set()
        }

        if packet.haslayer('IP'):
            packet_info['src_ip'] = packet['IP'].src
            packet_info['dst_ip'] = packet['IP'].dst

        if packet.haslayer('TCP'):
            packet_info['protocol'] = 'TCP'
            packet_info['src_port'] = packet['TCP'].sport
            packet_info['dst_port'] = packet['TCP'].dport

            flags = []
            if packet['TCP'].flags.S:
                flags.append('SYN')
            if packet['TCP'].flags.A:
                flags.append('ACK')
            if packet['TCP'].flags.F:
                flags.append('FIN')
            if packet['TCP'].flags.R:
                flags.append('RST')
            packet_info['flags'] = set(flags)

        elif packet.haslayer('UDP'):
            packet_info['protocol'] = 'UDP'
            packet_info['src_port'] = packet['UDP'].sport
            packet_info['dst_port'] = packet['UDP'].dport

        elif packet.haslayer('ICMP'):
            packet_info['protocol'] = 'ICMP'

        return packet_info

    except Exception as e:
        print(f"Error extracting packet info: {e}")
        return None
