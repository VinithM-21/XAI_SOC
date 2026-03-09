import threading
import time
from queue import Queue
from typing import Callable, Optional
from scapy.all import sniff, conf
from feature_extraction import FlowFeatureExtractor, extract_packet_info_from_scapy

class PacketCaptureEngine:
    def __init__(self, interface: str = None, filter_str: str = "ip"):
        self.interface = interface or conf.iface
        self.filter_str = filter_str
        self.is_running = False
        self.packet_queue = Queue(maxsize=10000)
        self.capture_thread = None
        self.stats = {
            'packets_captured': 0,
            'packets_processed': 0,
            'start_time': None
        }

    def packet_handler(self, packet):
        try:
            packet_info = extract_packet_info_from_scapy(packet)
            if packet_info:
                self.packet_queue.put(packet_info)
                self.stats['packets_captured'] += 1
        except Exception as e:
            print(f"Error in packet handler: {e}")

    def start_capture(self):
        if self.is_running:
            print("Capture already running")
            return

        self.is_running = True
        self.stats['start_time'] = time.time()

        print(f"Starting packet capture on interface: {self.interface}")
        print(f"Filter: {self.filter_str}")

        def capture_loop():
            try:
                sniff(
                    iface=self.interface,
                    filter=self.filter_str,
                    prn=self.packet_handler,
                    store=False,
                    stop_filter=lambda _: not self.is_running
                )
            except Exception as e:
                print(f"Error in capture loop: {e}")
                self.is_running = False

        self.capture_thread = threading.Thread(target=capture_loop, daemon=True)
        self.capture_thread.start()
        print("Packet capture started")

    def stop_capture(self):
        if not self.is_running:
            return

        print("Stopping packet capture...")
        self.is_running = False

        if self.capture_thread:
            self.capture_thread.join(timeout=5)

        print("Packet capture stopped")

    def get_packet(self, timeout: float = 1.0) -> Optional[dict]:
        try:
            return self.packet_queue.get(timeout=timeout)
        except:
            return None

    def get_stats(self) -> dict:
        elapsed = time.time() - self.stats['start_time'] if self.stats['start_time'] else 1
        return {
            'packets_captured': self.stats['packets_captured'],
            'packets_processed': self.stats['packets_processed'],
            'packets_per_second': self.stats['packets_captured'] / elapsed,
            'queue_size': self.packet_queue.qsize(),
            'is_running': self.is_running
        }

class RealTimeProcessor:
    def __init__(self, detection_callback: Callable):
        self.capture_engine = PacketCaptureEngine()
        self.feature_extractor = FlowFeatureExtractor()
        self.detection_callback = detection_callback
        self.is_running = False
        self.process_thread = None

    def start(self):
        if self.is_running:
            print("Processor already running")
            return

        self.is_running = True
        self.capture_engine.start_capture()

        def process_loop():
            print("Starting real-time processing loop...")
            last_cleanup = time.time()

            while self.is_running:
                packet_info = self.capture_engine.get_packet(timeout=0.5)

                if packet_info:
                    try:
                        flow_key = self.feature_extractor.update_flow(packet_info)

                        flow = self.feature_extractor.flows[flow_key]
                        total_packets = flow['fwd_packets'] + flow['bwd_packets']

                        if total_packets >= 5:
                            features = self.feature_extractor.extract_features(flow_key)
                            features['packet_info'] = packet_info

                            self.detection_callback(features)

                            self.capture_engine.stats['packets_processed'] += 1

                    except Exception as e:
                        print(f"Error processing packet: {e}")

                if time.time() - last_cleanup > 30:
                    removed = self.feature_extractor.clear_old_flows(max_age=60)
                    if removed > 0:
                        print(f"Cleaned up {removed} old flows")
                    last_cleanup = time.time()

            print("Processing loop stopped")

        self.process_thread = threading.Thread(target=process_loop, daemon=True)
        self.process_thread.start()
        print("Real-time processor started")

    def stop(self):
        if not self.is_running:
            return

        print("Stopping real-time processor...")
        self.is_running = False
        self.capture_engine.stop_capture()

        if self.process_thread:
            self.process_thread.join(timeout=5)

        print("Real-time processor stopped")

    def get_stats(self):
        return self.capture_engine.get_stats()
