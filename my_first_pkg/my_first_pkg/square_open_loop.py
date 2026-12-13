import math
import rclpy
from rclpy.node import Node
from geometry_msgs.msg import Twist


class SquareOpenLoop(Node):
    def __init__(self):
        super().__init__('square_open_loop')
        self.pub = self.create_publisher(Twist, '/turtle1/cmd_vel', 10)
        # self.dt = 0.1                                  # timer 週期（秒）
        # self.timer = self.create_timer(self.dt, self.on_timer)

        # self.state = 'forward'                         # 目前狀態
        # self.elapsed = 0.0                             # 這個狀態已經持續幾秒
        # self.sides_done = 0                            # 已經畫完幾邊
        # self.forward_time = 2.0                        # 1.0 × 2 秒 = 邊長 2
        # self.turn_time = (math.pi / 2) / 1.0           # 90° ÷ 1.0 rad/s ≈ 1.571 秒

        self.dt = 0.1
        self.timer = self.create_timer(self.dt, self.on_timer)
        self.state = 'forward'
        self.sides_done = 0
        self.ticks = 0                                   # 計次：這個狀態已經送了幾次指令
        self.forward_speed = 1.0
        self.forward_ticks = 20                          # 20 次 × 0.1 秒 = 2 秒 → 邊長 2
        self.turn_ticks = 16                             # 16 次 × 0.1 秒 = 1.6 秒
        self.turn_speed = (math.pi / 2) / (self.turn_ticks * self.dt)   # ≈ 0.98 rad/s，1.6 秒剛好 90°

    # def on_timer(self):
        # msg = Twist()                                  # 預設全部是 0（停止）

        # if self.state == 'forward':
        #     msg.linear.x = 1.0
        #     if self.elapsed >= self.forward_time:
        #         self.state = 'turn'
        #         self.elapsed = 0.0

        # elif self.state == 'turn':
        #     msg.angular.z = 1.0
        #     if self.elapsed >= self.turn_time:
        #         self.sides_done += 1
        #         if self.sides_done == 4:
        #             self.state = 'done'
        #         else:
        #             self.state = 'forward'
        #         self.elapsed = 0.0

        # # state == 'done' 時，msg 保持全 0，烏龜停下來
        # self.pub.publish(msg)
        # self.elapsed += self.dt                        # 每次 timer 經過 dt 秒

    def on_timer(self):
        msg = Twist()

        if self.state == 'forward':
            msg.linear.x = self.forward_speed
            self.ticks += 1
            if self.ticks >= self.forward_ticks:
                self.state = 'turn'
                self.ticks = 0

        elif self.state == 'turn':
            msg.angular.z = self.turn_speed
            self.ticks += 1
            if self.ticks >= self.turn_ticks:
                self.sides_done += 1
                if self.sides_done == 4:
                    self.state = 'done'
                else:
                    self.state = 'forward'
                self.ticks = 0

        self.pub.publish(msg)

def main():
    rclpy.init()
    node = SquareOpenLoop()
    rclpy.spin(node)
    node.destroy_node()
    rclpy.shutdown()