import math
import rclpy
from rclpy.node import Node
from geometry_msgs.msg import Twist
from turtlesim.msg import Pose


def normalize_angle(a):
    return math.atan2(math.sin(a), math.cos(a))


class SquareClosedLoop(Node):
    def __init__(self):
        super().__init__('square_closed_loop')
        self.pub = self.create_publisher(Twist, '/turtle1/cmd_vel', 10)
        self.sub = self.create_subscription(Pose, '/turtle1/pose', self.on_pose, 10)
        self.timer = self.create_timer(0.05, self.on_timer)

        self.pose = None
        self.state = 'wait'
        self.sides_done = 0
        self.side_length = 2.0
        self.target_theta = 0.0
        self.start_x = 0.0
        self.start_y = 0.0

        self.forward_speed = 1.0
        self.k_turn = 2.0
        self.max_turn_speed = 1.5
        self.angle_tolerance = 0.01

    def on_pose(self, msg):
        self.pose = msg

    def on_timer(self):
        if self.pose is None:
            return
        msg = Twist()
        p = self.pose

        if self.state == 'wait':
            self.target_theta = p.theta
            self.start_x = p.x
            self.start_y = p.y
            self.state = 'forward'

        elif self.state == 'forward':
            dist = math.hypot(p.x - self.start_x, p.y - self.start_y)
            if dist < self.side_length:
                msg.linear.x = self.forward_speed
                msg.angular.z = self.k_turn * normalize_angle(self.target_theta - p.theta)
            else:
                self.target_theta = normalize_angle(self.target_theta + math.pi / 2)
                self.state = 'turn'

        elif self.state == 'turn':
            error = normalize_angle(self.target_theta - p.theta)
            if abs(error) > self.angle_tolerance:
                speed = self.k_turn * error
                msg.angular.z = max(-self.max_turn_speed, min(self.max_turn_speed, speed))
            else:
                self.sides_done += 1
                if self.sides_done == 4:
                    self.state = 'done'
                else:
                    self.start_x = p.x
                    self.start_y = p.y
                    self.state = 'forward'

        self.pub.publish(msg)


def main():
    rclpy.init()
    node = SquareClosedLoop()
    rclpy.spin(node)
    node.destroy_node()
    rclpy.shutdown()