#include <chrono>
#include "rclcpp/rclcpp.hpp"
#include "geometry_msgs/msg/twist.hpp"
using namespace std::chrono_literals;

class CirclePublisher : public rclcpp::Node {
public:
  CirclePublisher() : Node("circle_publisher_cpp") {
    pub_ = create_publisher<geometry_msgs::msg::Twist>("/turtle1/cmd_vel", 10);
    timer_ = create_wall_timer(100ms, [this]() {
      geometry_msgs::msg::Twist msg;
      msg.linear.x = 2.0;
      msg.angular.z = 1.0;
      pub_->publish(msg);
    });
  }
private:
  rclcpp::Publisher<geometry_msgs::msg::Twist>::SharedPtr pub_;
  rclcpp::TimerBase::SharedPtr timer_;
};

int main(int argc, char **argv) {
  rclcpp::init(argc, argv);
  rclcpp::spin(std::make_shared<CirclePublisher>());
  rclcpp::shutdown();
  return 0;
}