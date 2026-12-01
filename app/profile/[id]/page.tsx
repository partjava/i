"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Card, Avatar, Typography, Tag, Space, Divider, Spin, message } from "antd";
import { UserOutlined, GithubOutlined, MailOutlined, GlobalOutlined, EnvironmentOutlined, CalendarOutlined } from "@ant-design/icons";
import SiteFooter from "@shared/components/SiteFooter";

const { Title, Text, Paragraph, Link } = Typography;

export default function UserProfilePage() {
  const { id } = useParams();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    // 尝试请求 /api/user/profile-by-id?id=xxx，如果没有该API可临时用 /api/user/profile
    fetch(`/api/user/profile-by-id?id=${id}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("用户不存在");
        const data = await res.json();
        // 解包 ApiResponse<{ data }> 或 { user } 格式
        const profileUser = data?.data ?? data?.user ?? (data?.id ? data : null);
        setUser(profileUser);
      })
      .catch(() => {
        message.error("用户不存在或已注销");
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <Spin size="large" />
      </div>
    );
  }
  if (!user) {
    return <div className="text-center text-gray-500 mt-20">未找到该用户</div>;
  }

  // 头像路径修正（优先使用 avatar 字段）
  let avatarSrc = undefined;
  const rawAvatar = user.avatar || user.image;
  if (rawAvatar) {
    avatarSrc = rawAvatar.startsWith('http')
      ? rawAvatar
      : `/avatars/${rawAvatar.replace(/^.*[\\/]/, '')}`;
  }

  return (
    <div className="min-h-[calc(100vh-70px)] bg-transparent flex flex-col">
      <div className="flex-1 w-full max-w-2xl mx-auto px-4 py-8">
        <Card className="shadow-xl border-0 overflow-hidden bg-white/82 dark:bg-[#151921]/82 backdrop-blur-md">
          <div className="text-center py-8">
            <div className="mb-6">
              <Avatar
                size={120}
                src={avatarSrc}
                icon={<UserOutlined />}
                className="mx-auto"
              />
            </div>
            <Title level={2} className="mb-2">
              {user.name || user.nickname || user.username || "未设置用户名"}
            </Title>
            {user.publicProfile === 0 && (
              <div className="max-w-md mx-auto my-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                🔒 该用户已开启隐私保护，仅展示基础名片
              </div>
            )}
            <Space direction="vertical" size="middle" className="mb-4">
              {user.email && (
                <Tag icon={<MailOutlined />} color="blue">
                  {user.email}
                </Tag>
              )}
              {user.github && (
                <Tag icon={<GithubOutlined />} color="black" onClick={() => window.open(`https://github.com/${user.github}`, "_blank")}
                  style={{ cursor: "pointer" }}>
                  {user.github}
                </Tag>
              )}
              {user.website && (
                <Tag icon={<GlobalOutlined />} color="cyan" onClick={() => window.open(user.website, "_blank")}
                  style={{ cursor: "pointer" }}>
                  {user.website}
                </Tag>
              )}
              {user.location && (
                <Tag icon={<EnvironmentOutlined />} color="green">
                  {user.location}
                </Tag>
              )}
            </Space>
            {user.bio && (
              <Paragraph className="max-w-xl mx-auto text-lg text-gray-700 mt-4">
                {user.bio}
              </Paragraph>
            )}
            <Divider />
            <div className="flex flex-wrap justify-center gap-4 text-gray-500 text-sm">
              {user.createdAt && (
                <span><CalendarOutlined /> 注册时间：{new Date(user.createdAt).toLocaleDateString()}</span>
              )}
              {user.updatedAt && (
                <span><CalendarOutlined /> 最近更新：{new Date(user.updatedAt).toLocaleDateString()}</span>
              )}
            </div>
          </div>
        </Card>
        {/* 可扩展：成就、学习统计等 */}
      </div>
      <SiteFooter className="mt-auto" />
    </div>
  );
} 