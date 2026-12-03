import { memo, useCallback, useMemo, useState } from 'react'
import { View } from 'react-native'

import Image from '@/components/common/Image'
import IOSIcon from '@/components/ios/Icon'
import IOSText from '@/components/ios/Text'
import { useIOSTheme } from '@/theme/ios/useIOSTheme'
import { useI18n } from '@/lang'
import { useLayout } from '@/utils/hooks'
import { type Comment } from '../utils'
import CommentImage from './CommentImage'
import CommentText from './CommentText'

const AVATAR_SIZE = 36
const REPLY_INDENT = 47

/** 头像兜底：用昵称首字 + 柔和底色（原型 .cm-av） */
const AVATAR_COLORS = [
  { bg: '#F3D9D4', fg: 'rgba(120, 62, 52, 0.55)' },
  { bg: '#D9E6F5', fg: 'rgba(44, 82, 128, 0.55)' },
  { bg: '#DDEBDA', fg: 'rgba(55, 102, 58, 0.55)' },
  { bg: '#EFE3C9', fg: 'rgba(122, 89, 36, 0.55)' },
  { bg: '#E4DCF2', fg: 'rgba(84, 58, 125, 0.55)' },
  { bg: '#F0DDE8', fg: 'rgba(125, 55, 95, 0.55)' },
]

const getAvatarColor = (name: string) => {
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0
  return AVATAR_COLORS[hash % AVATAR_COLORS.length]
}

/** 评论头像：有图用图，没有/加载失败时用昵称首字 */
const Avatar = memo(({ comment }: { comment: Comment }) => {
  const [isAvatarError, setIsAvatarError] = useState(false)
  const handleAvatarError = useCallback(() => { setIsAvatarError(true) }, [])
  const fallback = useMemo(() => getAvatarColor(comment.userName || ''), [comment.userName])

  if (comment.avatar && !isAvatarError) {
    return (
      <Image
        url={comment.avatar}
        onError={handleAvatarError}
        style={{ width: AVATAR_SIZE, height: AVATAR_SIZE, borderRadius: AVATAR_SIZE / 2, flexShrink: 0 }}
      />
    )
  }
  return (
    <View style={{
      width: AVATAR_SIZE,
      height: AVATAR_SIZE,
      borderRadius: AVATAR_SIZE / 2,
      flexShrink: 0,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: fallback.bg,
    }}>
      <IOSText size={14} weight="700" color={fallback.fg} numberOfLines={1}>
        {(comment.userName || '?').slice(0, 1)}
      </IOSText>
    </View>
  )
})

/** 楼层内嵌的回复：紧凑一行，不再重复整套头像/操作 */
const ReplyRow = memo(({ comment }: { comment: Comment }) => {
  const { colors } = useIOSTheme()
  return (
    <View style={{ paddingVertical: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <IOSText size={12} weight="600" numberOfLines={1} style={{ flexShrink: 1 }}>{comment.userName}</IOSText>
        {comment.timeStr
          ? <IOSText size={10} color={colors.tertiaryLabel} numberOfLines={1} style={{ flexShrink: 0 }}>{comment.timeStr}</IOSText>
          : null}
      </View>
      <IOSText size={13} color={colors.secondaryLabel} style={{ marginTop: 2, lineHeight: 19 }}>{comment.text}</IOSText>
    </View>
  )
})

/** iOS 评论楼层（原型 .cm-item）：头像 + 昵称/热评/时间 + 正文 + 点赞。 */
const CommentFloor = memo(({ comment, isFirst }: {
  comment: Comment
  isFirst?: boolean
}) => {
  const { colors, hairline } = useIOSTheme()
  const { onLayout, width } = useLayout()
  const t = useI18n()

  const replyComments = useMemo(() => {
    if (!comment.reply?.length) return null
    return (
      <View style={{
        marginTop: 8,
        marginLeft: REPLY_INDENT,
        paddingLeft: 10,
        borderLeftWidth: 2,
        borderLeftColor: colors.quaternaryFill,
      }}>
        {comment.reply.map(c => <ReplyRow comment={c} key={`${comment.id}_${c.id}`} />)}
      </View>
    )
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <View style={{
      paddingHorizontal: 20,
      paddingVertical: 13,
      borderTopWidth: isFirst ? 0 : hairline,
      borderTopColor: colors.separator,
    }}>
      <View style={{ flexDirection: 'row' }}>
        <Avatar comment={comment} />
        <View style={{ flex: 1, minWidth: 0, marginLeft: 11 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <IOSText size={13} weight="600" numberOfLines={1} style={{ flexShrink: 1 }}>{comment.userName}</IOSText>
            {comment.location
              ? (
                  <IOSText size={11} color={colors.tertiaryLabel} numberOfLines={1} style={{ flexShrink: 0 }}>
                    {comment.location}
                  </IOSText>
                )
              : null}
            <IOSText
              size={11}
              color={colors.tertiaryLabel}
              numberOfLines={1}
              style={{ marginLeft: 'auto', flexShrink: 0 }}
            >{comment.timeStr}</IOSText>
          </View>
          <CommentText text={comment.text} />
          {
            comment.images?.length
              ? (
                  <View style={{ flexDirection: 'row', paddingTop: 6, width: '100%' }} onLayout={onLayout}>
                    {
                      comment.images.map((url, index) => <CommentImage key={String(index)} url={url} maxWidth={width} />)
                    }
                  </View>
                )
              : null
          }
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18, marginTop: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <IOSIcon name="love" size={15} color={colors.secondaryLabel} />
              <IOSText size={12} color={colors.secondaryLabel} numberOfLines={1}>
                {comment.likedCount != null ? comment.likedCount.toLocaleString('en-US') : ''}
              </IOSText>
            </View>
            {comment.replyNum
              ? <IOSText size={12} color={colors.secondaryLabel}>{t('comment_replies', { total: comment.replyNum })}</IOSText>
              : null}
          </View>
        </View>
      </View>
      {replyComments}
    </View>
  )
})

export default CommentFloor
