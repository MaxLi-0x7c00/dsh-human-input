/**
 * Client half of @ilyai08/dsh-human-input.
 *
 * Everything here is plain browser JavaScript: the whole UI is built with
 * React.createElement, styles are inline and read the host's theme tokens,
 * and the only modules requested are the baseline React packages.
 */
window.__ModuleLoader__.load({
  id: '@ilyai08/dsh-human-input',
  factory(require) {
    const React = require('react')
    const { createPortal } = require('react-dom')

    const NS = 'human-input'
    const ROW_ID = 'human-input'
    const PACKAGE = '@ilyai08/dsh-human-input'

    /* DICT_BEGIN */
    const DICT = {
      zh: {
        'title': '我的输入',
        'page.subtitle': '全部会话中你亲手输入的文字统计',
        'pill.label': '{chars} 字',
        'pill.aria': '我的输入 {chars} 字，打开本会话明细',
        'pill.title': '查看本会话的输入明细',
        'dialog.summary': '{messages} 条 · {chars} 字',
        'metric.chars': '总输入字符',
        'metric.messages': '消息条数',
        'metric.maxChars': '最长一条字数',
        'metric.sessions': '会话数',
        'metric.avgMessage': '平均每条字数',
        'metric.firstAt': '首次输入',
        'metric.lastAt': '最近输入',
        'metric.avgMessageHint': '总字符数 ÷ 人工消息条数',
        'metric.activeDays': '活跃天数',
        'summary.lifetime': '全部时间：{chars} 字 · {messages} 条 · {sessions} 个会话',
        'range.label': '时间范围',
        'range.today': '今天',
        'range.7d': '近 7 天',
        'range.30d': '近 30 天',
        'action.refresh': '重新统计',
        'action.refreshing': '正在统计…',
        'action.retry': '重试',
        'status.loading': '正在统计历史输入…',
        'status.scanning': '正在统计历史输入…',
        'status.progress': '已扫描 {scanned} / {total} 个会话',
        'status.scanNote': '首次统计会在后台只读扫描全部历史会话，期间可以继续使用应用。',
        'status.updatedAt': '统计完成于 {time}',
        'status.errors': '{errors} 个会话读取失败，已跳过',
        'status.skipped': '已跳过 {skipped} 个待迁移会话',
        'status.unavailable': '全部会话统计暂不可用：宿主没有提供会话查询服务。',
        'status.error': '统计请求失败',
        'status.errorDetail': '详情：{detail}',
        'chart.dailyTitle': '每日输入字数',
        'chart.dailyHint': '按宿主本地日期统计你输入的字数',
        'chart.dailyAria': '每日输入字数柱状图，共 {chars} 字',
        'chart.hoursTitle': '24 小时输入字数分布',
        'chart.hoursHint': '按宿主本地小时统计你输入的字数',
        'chart.hoursAria': '24 小时输入字数分布柱状图，共 {chars} 字',
        'chart.dayTooltip': '{day}：{chars} 字，{messages} 条',
        'chart.hourTooltip': '{hour} 时：{chars} 字',
        'chart.empty': '暂无输入数据',
        'sessions.title': '输入最多的会话',
        'sessions.hint': '所选范围内按输入字数排序，最多显示 20 个',
        'sessions.colSession': '会话',
        'sessions.colChars': '字数',
        'sessions.colMessages': '消息',
        'sessions.empty': '所选范围内还没有人工输入会话',
        'config.title': '在左侧菜单显示',
        'config.description': '控制左侧边栏里的「我的输入」入口；关闭后入口和对应页面一起隐藏，输入框下方的统计不受影响。',
        'config.loading': '正在读取配置…',
        'config.unavailable': '配置暂不可用',
        'config.readonly': '当前配置不可编辑',
        'config.saving': '正在保存…',
        'config.saveFailed': '保存失败，请重试',
      },
      en: {
        'title': 'My Input',
        'page.subtitle': 'Human-authored text across all sessions',
        'pill.label': '{chars} chars',
        'pill.aria': "My input {chars} characters. Open this session's details.",
        'pill.title': "View this session's input breakdown",
        'dialog.summary': '{messages} messages · {chars} chars',
        'metric.chars': 'Characters typed',
        'metric.messages': 'Messages',
        'metric.maxChars': 'Longest message',
        'metric.sessions': 'Sessions',
        'metric.avgMessage': 'Chars per message',
        'metric.firstAt': 'First input',
        'metric.lastAt': 'Last input',
        'metric.avgMessageHint': 'Total characters ÷ human messages',
        'metric.activeDays': 'Active days',
        'summary.lifetime': 'All time: {chars} chars · {messages} messages · {sessions} sessions',
        'range.label': 'Range',
        'range.today': 'Today',
        'range.7d': 'Last 7 days',
        'range.30d': 'Last 30 days',
        'action.refresh': 'Refresh',
        'action.refreshing': 'Scanning…',
        'action.retry': 'Retry',
        'status.loading': 'Scanning history…',
        'status.scanning': 'Scanning history…',
        'status.progress': 'Scanned {scanned} of {total} sessions',
        'status.scanNote': 'The first scan reads all history in the background. You can keep using the app while it runs.',
        'status.updatedAt': 'Completed {time}',
        'status.errors': "{errors} sessions couldn't be read and were skipped",
        'status.skipped': 'Skipped {skipped} sessions that need migration',
        'status.unavailable': "All-session statistics are unavailable: the host isn't providing session queries.",
        'status.error': "Couldn't load statistics",
        'status.errorDetail': 'Details: {detail}',
        'chart.dailyTitle': 'Characters typed per day',
        'chart.dailyHint': "Characters you typed, by the host's local date",
        'chart.dailyAria': 'Bar chart of characters typed per day, {chars} chars total',
        'chart.hoursTitle': 'Characters typed by hour',
        'chart.hoursHint': "Characters you typed, by the host's local hour",
        'chart.hoursAria': 'Bar chart of characters typed by hour, {chars} chars total',
        'chart.dayTooltip': '{day}: {chars} chars, {messages} messages',
        'chart.hourTooltip': '{hour}:00 — {chars} chars',
        'chart.empty': 'No input data yet',
        'sessions.title': 'Top sessions by human input',
        'sessions.hint': 'Sorted by characters typed in the selected range; shows up to 20',
        'sessions.colSession': 'Session',
        'sessions.colChars': 'Chars',
        'sessions.colMessages': 'Messages',
        'sessions.empty': 'No human input in the selected range',
        'config.title': 'Show in the left sidebar',
        'config.description': 'Controls the My Input entry in the left sidebar. Turning it off hides both the entry and its page; the counter below the composer is unaffected.',
        'config.loading': 'Loading configuration…',
        'config.unavailable': 'Configuration is unavailable',
        'config.readonly': 'Configuration is read-only',
        'config.saving': 'Saving…',
        'config.saveFailed': "Couldn't save; try again.",
      },
    }
    /* DICT_END */

    const h = React.createElement
    const NOOP = () => {}

    const theme = {
      base: 'var(--dsw-alias-bg-base)',
      layer1: 'var(--dsw-alias-bg-layer-1)',
      layer2: 'var(--dsw-alias-bg-layer-2)',
      border1: 'var(--dsw-alias-border-l1)',
      border2: 'var(--dsw-alias-border-l2)',
      brand: 'var(--dsw-alias-brand-primary)',
      primary: 'var(--dsw-alias-label-primary)',
      secondary: 'var(--dsw-alias-label-secondary)',
      tertiary: 'var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary))',
      error: 'var(--dsw-alias-state-error-primary)',
      warn: 'var(--dsw-alias-state-warn-primary)',
    }

    function finiteOr(value, fallback = 0) {
      return typeof value === 'number' && Number.isFinite(value) ? value : fallback
    }

    function fmtInt(value) {
      const n = Math.round(finiteOr(value, 0))
      try {
        return n.toLocaleString()
      } catch {
        return String(n)
      }
    }

    function fmtAvg(value) {
      const n = finiteOr(value, 0)
      if (!(n > 0)) return '—'
      const rounded = Math.round(n * 10) / 10
      if (Number.isInteger(rounded)) return fmtInt(rounded)
      try {
        return rounded.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
      } catch {
        return String(rounded)
      }
    }

    function fmtDateTime(ms) {
      if (typeof ms !== 'number' || !Number.isFinite(ms)) return '—'
      try {
        return new Date(ms).toLocaleString(undefined, {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      } catch {
        return '—'
      }
    }

    function shortSessionId(value) {
      const id = typeof value === 'string' ? value : ''
      const trimmed = id.startsWith('session-') ? id.slice(8) : id
      if (trimmed.length <= 14) return trimmed
      return trimmed.slice(0, 8) + '…' + trimmed.slice(-4)
    }

    function dayLabel(day) {
      if (typeof day !== 'string' || day === '') return ''
      return day.length >= 10 ? day.slice(5) : day
    }

    function readShowSidebarEntry(value) {
      if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
        const field = value.showSidebarEntry
        if (typeof field === 'boolean') return field
        if (field !== null && typeof field === 'object' && typeof field.get === 'function') {
          try {
            return field.get() !== false
          } catch {
            return true
          }
        }
      }
      return true
    }

    const cardStyle = {
      boxSizing: 'border-box',
      minWidth: 0,
      background: theme.layer1,
      border: 'none',
      borderRadius: 12,
      padding: '12px 14px',
    }

    const subtleButtonStyle = {
      boxSizing: 'border-box',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      padding: '3px 12px',
      border: '1px solid ' + theme.border2,
      borderRadius: 999,
      background: theme.layer2,
      color: theme.secondary,
      fontSize: 12,
      lineHeight: '18px',
      fontFamily: 'inherit',
      whiteSpace: 'nowrap',
    }
    const subtleButtonHoverStyle = { borderColor: theme.secondary, color: theme.primary }
    const retryButtonStyle = { ...subtleButtonStyle, padding: '2px 10px' }

    const pillStyle = {
      display: 'inline-flex',
      alignItems: 'center',
      gap: 6,
      padding: '2px 6px',
      border: 'none',
      borderRadius: 6,
      background: 'transparent',
      color: theme.secondary,
      fontSize: 12,
      lineHeight: '18px',
      fontFamily: 'inherit',
      cursor: 'pointer',
      whiteSpace: 'nowrap',
      fontVariantNumeric: 'tabular-nums',
    }
    const pillHoverStyle = { background: theme.layer2, color: theme.primary }

    const popoverBaseStyle = {
      position: 'fixed',
      zIndex: 1200,
      boxSizing: 'border-box',
      width: 'min(320px, calc(100vw - 16px))',
      maxHeight: 'min(70vh, 520px)',
      overflowY: 'auto',
      padding: 16,
      border: '1px solid ' + theme.border1,
      borderRadius: 12,
      // Match the host's stat panel: translucent menu surface + backdrop blur.
      // Both tokens are declared on body by ui-theme; fall back to the opaque
      // raised surface when a theme omits them.
      background: 'var(--dsw-specific-menu, ' + theme.layer1 + ')',
      backdropFilter: 'var(--dsw-menu-backdrop-filter, blur(20px) saturate(150%))',
      WebkitBackdropFilter: 'var(--dsw-menu-backdrop-filter, blur(20px) saturate(150%))',
      color: theme.primary,
      // The host's menu stroke rides inside the elevation shadow; rebind it to
      // the same subtle border token the host panel uses.
      '--dsw-elevation-stroke-color': 'var(--dsw-alias-border-l1)',
      boxShadow: 'var(--dsw-elevation-prominent, 0 0 0 0.5px ' + theme.border1 + ', 0 8px 24px rgba(0, 0, 0, 0.16))',
      fontSize: 12,
      lineHeight: '18px',
      fontFamily: 'inherit',
      outline: 'none',
    }

    const smallLabelStyle = { fontSize: 11, lineHeight: '16px', color: theme.secondary }

    const pageRootStyle = {
      boxSizing: 'border-box',
      display: 'flex',
      flexDirection: 'column',
      width: '100%',
      height: '100%',
      minWidth: 0,
      minHeight: 0,
      overflow: 'hidden',
      background: theme.base,
      color: theme.primary,
      fontSize: 13,
      lineHeight: '20px',
      fontFamily: 'inherit',
    }
    const pageScrollStyle = { flex: '1 1 auto', minHeight: 0, overflowY: 'auto', overflowX: 'hidden' }
    const pageContentStyle = {
      boxSizing: 'border-box',
      width: '100%',
      maxWidth: 1180,
      margin: '0 auto',
      padding: '0 24px 32px',
    }
    const chartCardStyle = { ...cardStyle, padding: '14px 16px' }
    const kpiCardStyle = { ...cardStyle, padding: '12px 14px' }
    const chartTitleStyle = { margin: 0, fontSize: 13, fontWeight: 600, lineHeight: '20px', color: theme.primary }
    const chartHintStyle = { margin: '2px 0 12px', fontSize: 11, lineHeight: '16px', color: theme.secondary }
    const chartEmptyStyle = { padding: '24px 0', textAlign: 'center', fontSize: 12, color: theme.secondary }
    const chartBarsStyle = {
      display: 'flex',
      alignItems: 'flex-end',
      gap: 2,
      height: 120,
      borderBottom: '1px solid ' + theme.border2,
    }
    const progressTrackStyle = {
      height: 6,
      marginTop: 10,
      borderRadius: 999,
      background: theme.layer2,
      overflow: 'hidden',
    }
    const progressFillStyle = { height: '100%', borderRadius: 999, background: theme.brand }
    const notesRowStyle = {
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: '4px 16px',
      fontSize: 11,
      lineHeight: '16px',
      color: theme.secondary,
    }
    const errorBannerStyle = {
      boxSizing: 'border-box',
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'flex-start',
      gap: 12,
      marginBottom: 12,
      padding: '10px 12px',
      border: '1px solid ' + theme.border2,
      borderRadius: 12,
      background: theme.layer1,
    }
    const switchButtonStyle = {
      boxSizing: 'border-box',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      flex: 'none',
      width: 46,
      height: 30,
      padding: 4,
      border: 'none',
      borderRadius: 999,
      background: 'transparent',
      fontFamily: 'inherit',
    }
    const switchHoverStyle = { background: theme.layer2 }
    const switchTrackStyle = {
      boxSizing: 'border-box',
      display: 'inline-flex',
      alignItems: 'center',
      width: 38,
      height: 22,
      padding: 2,
      border: '1px solid ' + theme.border2,
      borderRadius: 999,
      flex: 'none',
    }
    const switchKnobStyle = {
      display: 'block',
      width: 16,
      height: 16,
      borderRadius: '50%',
      flex: 'none',
    }

    /**
     * Native button with hover and keyboard-focus feedback. Focus feedback is
     * inline because no stylesheet is appended and inline styles cannot express
     * :focus-visible or :hover.
     */
    const HiButton = React.forwardRef(function HiButton(props, ref) {
      const { style, hoverStyle, children, disabled = false, type, ...rest } = props
      const [hovered, setHovered] = React.useState(false)
      const [focusRing, setFocusRing] = React.useState(false)
      return h('button', {
        ...rest,
        ref,
        type: typeof type === 'string' ? type : 'button',
        disabled: disabled === true,
        onMouseEnter: () => setHovered(true),
        onMouseLeave: () => setHovered(false),
        onFocus: (event) => {
          let visible = true
          try {
            visible = typeof event.currentTarget.matches === 'function'
              ? event.currentTarget.matches(':focus-visible')
              : true
          } catch {
            visible = true
          }
          setFocusRing(visible)
        },
        onBlur: () => setFocusRing(false),
        style: {
          ...style,
          ...(hovered && disabled !== true && hoverStyle !== undefined ? hoverStyle : null),
          ...(focusRing ? { outline: '2px solid ' + theme.brand, outlineOffset: 2 } : null),
        },
      }, children)
    })

    function KeyboardIcon({ size = 14 }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 16 16',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.3,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
        focusable: 'false',
      },
        h('rect', { x: 1.5, y: 3.5, width: 13, height: 9, rx: 2 }),
        h('path', { d: 'M4.25 6.5h1.5M7.25 6.5h1.5M10.25 6.5h1.5M4.25 9.25h7.5' })
      )
    }

    function SidebarIcon(props) {
      return h(KeyboardIcon, { size: typeof props.size === 'number' ? props.size : 18 })
    }

    function HumanInputPill(props) {
      const t = typeof props.t === 'function' ? props.t : (key) => key
      const value = props.useProjection('humanInput')
      const triggerRef = React.useRef(null)
      const panelRef = React.useRef(null)
      const [open, setOpen] = React.useState(false)
      const [position, setPosition] = React.useState(null)
      const dialogId = React.useId()
      const sessionId = props.sessionId

      const safe = value !== null && typeof value === 'object' ? value : null
      const chars = finiteOr(safe?.chars, 0)
      const maxChars = finiteOr(safe?.maxChars, 0)
      const messages = finiteOr(safe?.messages, 0)
      const firstAt = safe?.firstAt ?? null
      const lastAt = safe?.lastAt ?? null
      const visible = messages > 0

      React.useEffect(() => {
        setOpen(false)
      }, [sessionId])

      React.useEffect(() => {
        if (!visible) setOpen(false)
      }, [visible])

      const updatePosition = React.useCallback(() => {
        const trigger = triggerRef.current
        const panel = panelRef.current
        if (trigger === null || panel === null) return
        const rect = trigger.getBoundingClientRect()
        const panelRect = panel.getBoundingClientRect()
        const viewportWidth = window.innerWidth
        const viewportHeight = window.innerHeight
        const margin = 8
        const width = panelRect.width > 0 ? panelRect.width : Math.min(320, viewportWidth - margin * 2)
        const height = panelRect.height
        let left = rect.left
        if (left + width > viewportWidth - margin) left = viewportWidth - margin - width
        left = Math.max(margin, left)
        let top = rect.top - height - margin
        if (top < margin) {
          const below = rect.bottom + margin
          top = below + height <= viewportHeight - margin
            ? below
            : Math.max(margin, viewportHeight - margin - height)
        }
        setPosition((previous) => (
          previous !== null && previous.left === left && previous.top === top
            ? previous
            : { left, top }
        ))
      }, [])

      React.useLayoutEffect(() => {
        if (open && visible) updatePosition()
      }, [open, visible, updatePosition, chars, maxChars, messages, firstAt, lastAt])

      React.useEffect(() => {
        if (!open || !visible) return undefined
        const trigger = triggerRef.current
        const panel = panelRef.current
        const restore = () => {
          if (trigger !== null) {
            try {
              trigger.focus()
            } catch {
              // The trigger may already have left the document.
            }
          }
        }
        const onKeyDown = (event) => {
          if (event.key !== 'Escape' || event.isComposing === true) return
          event.preventDefault()
          event.stopPropagation()
          setOpen(false)
          restore()
        }
        const onPointerDown = (event) => {
          const target = event.target
          if (target instanceof Node && (
            (trigger !== null && trigger.contains(target))
            || (panel !== null && panel.contains(target))
          )) return
          setOpen(false)
        }
        document.addEventListener('keydown', onKeyDown, true)
        document.addEventListener('pointerdown', onPointerDown, true)
        return () => {
          document.removeEventListener('keydown', onKeyDown, true)
          document.removeEventListener('pointerdown', onPointerDown, true)
        }
      }, [open, visible])

      React.useEffect(() => {
        if (!open || !visible) return undefined
        let cancelled = false
        const focusPanel = () => {
          if (cancelled) return
          const panel = panelRef.current
          if (panel === null) return
          try {
            panel.focus({ preventScroll: true })
          } catch {
            panel.focus()
          }
        }
        if (typeof requestAnimationFrame !== 'function') {
          focusPanel()
          return () => {
            cancelled = true
          }
        }
        const frame = requestAnimationFrame(focusPanel)
        return () => {
          cancelled = true
          cancelAnimationFrame(frame)
        }
      }, [open, visible])

      React.useEffect(() => {
        if (!open || !visible) return undefined
        const handle = () => updatePosition()
        handle()
        const frame = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(handle) : 0
        window.addEventListener('resize', handle)
        window.addEventListener('scroll', handle, true)
        let observer
        if (typeof ResizeObserver === 'function' && panelRef.current !== null) {
          observer = new ResizeObserver(handle)
          observer.observe(panelRef.current)
        }
        return () => {
          if (frame !== 0 && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame)
          window.removeEventListener('resize', handle)
          window.removeEventListener('scroll', handle, true)
          if (observer !== undefined) observer.disconnect()
        }
      }, [open, visible, updatePosition])

      if (!visible) return null

      let popover = null
      if (open && typeof document !== 'undefined') {
        const averagePerMessage = messages > 0 ? chars / messages : 0
        const rows = [
          { key: 'avg-message', label: t('metric.avgMessage'), value: fmtAvg(averagePerMessage) },
          { key: 'max', label: t('metric.maxChars'), value: fmtInt(maxChars) },
          { key: 'first', label: t('metric.firstAt'), value: fmtDateTime(firstAt) },
          { key: 'last', label: t('metric.lastAt'), value: fmtDateTime(lastAt) },
        ]
        const rowStyle = {
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          gap: 12,
          fontSize: 12,
          lineHeight: '18px',
        }
        const rowLabelStyle = { flex: 'none', color: theme.tertiary }
        const rowValueStyle = {
          minWidth: 0,
          color: theme.secondary,
          textAlign: 'right',
          fontVariantNumeric: 'tabular-nums',
          overflowWrap: 'anywhere',
        }
        popover = createPortal(
          h('div', {
            ref: panelRef,
            id: dialogId,
            role: 'dialog',
            'aria-label': t('title'),
            tabIndex: -1,
            'data-human-input-popover': 'true',
            style: {
              ...popoverBaseStyle,
              left: position === null ? 0 : position.left,
              top: position === null ? 0 : position.top,
              visibility: position === null ? 'hidden' : 'visible',
            },
          },
            h('div', { style: { display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 } },
              h('span', { 'aria-hidden': 'true', style: { display: 'inline-flex', flex: 'none', color: theme.primary } },
                h(KeyboardIcon, { size: 14 })
              ),
              h('h2', {
                style: {
                  flex: 'none',
                  margin: 0,
                  color: theme.primary,
                  fontSize: 12,
                  fontWeight: 500,
                  lineHeight: '18px',
                  whiteSpace: 'nowrap',
                },
              }, t('title')),
              h('span', {
                style: {
                  flex: '1 1 auto',
                  minWidth: 0,
                  textAlign: 'right',
                  color: theme.primary,
                  fontSize: 12,
                  fontWeight: 500,
                  lineHeight: '18px',
                  fontVariantNumeric: 'tabular-nums',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                },
              }, t('dialog.summary', { messages: fmtInt(messages), chars: fmtInt(chars) }))
            ),
            h('div', {
              role: 'group',
              'aria-label': t('title'),
              style: {
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                paddingTop: 10,
                borderTop: '0.5px solid ' + theme.border2,
              },
            }, rows.map((row) => h('div', {
              key: row.key,
              style: rowStyle,
            },
              h('span', { style: rowLabelStyle }, row.label),
              h('span', { style: rowValueStyle }, row.value)
            )))
          ),
          document.body
        )
      }

      return h(React.Fragment, null,
        h('span', { style: { display: 'inline-flex', alignItems: 'center' } },
          h(HiButton, {
            ref: triggerRef,
            'data-human-input-pill': 'true',
            style: pillStyle,
            hoverStyle: pillHoverStyle,
            'aria-label': t('pill.aria', { chars: fmtInt(chars) }),
            'aria-haspopup': 'dialog',
            'aria-expanded': open,
            'aria-controls': open ? dialogId : undefined,
            title: t('pill.title'),
            onClick: () => setOpen((wasOpen) => !wasOpen),
          },
            h(KeyboardIcon, { size: 14 }),
            h('span', { style: { fontVariantNumeric: 'tabular-nums' } }, t('pill.label', { chars: fmtInt(chars) }))
          )
        ),
        popover
      )
    }

    function SectionHeader(props) {
      return h('div', { style: { display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: '4px 10px', marginBottom: 18 } },
        h('h1', {
          style: { margin: 0, fontSize: 20, fontWeight: 600, lineHeight: '28px', overflowWrap: 'anywhere' },
        }, props.t('title')),
        props.subtitle === undefined
          ? null
          : h('span', { style: { fontSize: 12, lineHeight: '18px', color: theme.secondary } }, props.subtitle)
      )
    }

    function ProgressBar(props) {
      const total = finiteOr(props.total, 0)
      const scanned = finiteOr(props.scanned, 0)
      const ratio = total > 0 ? Math.max(0, Math.min(1, scanned / total)) : 0
      return h('div', {
        role: 'progressbar',
        'aria-valuemin': 0,
        'aria-valuemax': total > 0 ? total : undefined,
        'aria-valuenow': total > 0 ? Math.min(scanned, total) : undefined,
        'aria-label': props.label,
        style: progressTrackStyle,
      }, h('div', {
        style: {
          ...progressFillStyle,
          width: total > 0 ? Math.round(ratio * 100) + '%' : '0%',
        },
      }))
    }

    const RANGE_OPTIONS = [
      { key: 'today', labelKey: 'range.today' },
      { key: '7d', labelKey: 'range.7d' },
      { key: '30d', labelKey: 'range.30d' },
    ]
    const CHART_PLOT_HEIGHT = 120
    const CHART_AXIS_WIDTH = 36

    /** Integer Y-axis scale: bottom 0, middle half, top at least the tallest bar. */
    function axisScale(maxValue) {
      const max = Math.ceil(finiteOr(maxValue, 0))
      if (!(max > 0)) return { max: 1, ticks: [1, 0.5, 0] }
      const step = Math.max(1, Math.ceil(max / 2))
      const top = step * 2
      return { max: top, ticks: [top, step, 0] }
    }

    function ChartAxis({ ticks }) {
      return h('div', {
        'aria-hidden': 'true',
        style: {
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flex: 'none',
          width: CHART_AXIS_WIDTH,
          height: CHART_PLOT_HEIGHT,
          color: theme.secondary,
          fontSize: 10,
          lineHeight: '12px',
          fontVariantNumeric: 'tabular-nums',
        },
      }, ticks.map((value, index) => h('span', { key: index }, fmtInt(value))))
    }

    function ChartBars({ values, scale, tooltipFor }) {
      return h('div', {
        'aria-hidden': 'true',
        style: { position: 'relative', flex: '1 1 auto', minWidth: 0, height: CHART_PLOT_HEIGHT },
      },
        h('div', {
          style: {
            position: 'absolute',
            left: 0,
            right: 0,
            top: '50%',
            borderTop: '0.5px solid ' + theme.border2,
          },
        }),
        h('div', {
          style: {
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            borderTop: '0.5px solid ' + theme.border2,
          },
        }),
        h('div', {
          style: {
            position: 'absolute',
            inset: 0,
            display: 'grid',
            gridTemplateColumns: 'repeat(' + Math.max(values.length, 1) + ', minmax(0, 1fr))',
            gap: 2,
            alignItems: 'end',
          },
        }, values.map((value, index) => h('div', {
          key: index,
          title: typeof tooltipFor === 'function' ? tooltipFor(index, value) : undefined,
          style: { display: 'flex', alignItems: 'flex-end', height: '100%', minWidth: 0 },
        }, h('div', {
          style: {
            width: '100%',
            height: (value > 0 ? Math.max(2, Math.round((value / scale.max) * 100)) : 0) + '%',
            borderRadius: '2px 2px 0 0',
            background: theme.brand,
          },
        }))))
      )
    }

    function ChartFrame({ values, scale, tooltipFor, labels }) {
      return h(React.Fragment, null,
        h('div', { style: { display: 'flex', alignItems: 'stretch', gap: 6 } },
          h(ChartAxis, { ticks: scale.ticks }),
          h(ChartBars, { values, scale, tooltipFor })
        ),
        h('div', { style: { display: 'flex', gap: 6, marginTop: 4 } },
          h('div', { 'aria-hidden': 'true', style: { width: CHART_AXIS_WIDTH, flex: 'none' } }),
          h('div', {
            'aria-hidden': 'true',
            style: {
              flex: '1 1 auto',
              minWidth: 0,
              display: 'grid',
              gridTemplateColumns: 'repeat(' + Math.max(values.length, 1) + ', minmax(0, 1fr))',
              gap: 2,
            },
          }, labels.map((label, index) => h('div', {
            key: index,
            style: {
              fontSize: 10,
              lineHeight: '14px',
              color: theme.secondary,
              whiteSpace: 'nowrap',
              textAlign: 'center',
              overflow: 'hidden',
              fontVariantNumeric: 'tabular-nums',
            },
          }, label)))
        )
      )
    }

    function DailyChart({ t, daily }) {
      const list = Array.isArray(daily) ? daily.filter((entry) => entry !== null && typeof entry === 'object') : []
      const values = list.map((entry) => finiteOr(entry.chars, 0))
      const totalChars = values.reduce((sum, value) => sum + value, 0)
      const hasChars = values.some((value) => value > 0)
      const scale = axisScale(Math.max(0, ...values))
      const tickIndices = []
      if (list.length > 0) {
        const tickCount = Math.min(5, list.length)
        for (let tick = 0; tick < tickCount; tick += 1) {
          tickIndices.push(Math.round(tick * (list.length - 1) / Math.max(1, tickCount - 1)))
        }
      }
      const labels = list.map((entry, index) => (tickIndices.includes(index) ? dayLabel(entry.day) : ''))
      const tooltipFor = (index) => {
        const entry = list[index]
        return t('chart.dayTooltip', {
          day: typeof entry.day === 'string' ? entry.day : '',
          chars: fmtInt(finiteOr(entry.chars, 0)),
          messages: fmtInt(finiteOr(entry.messages, 0)),
        })
      }
      return h('section', { style: chartCardStyle, 'aria-label': t('chart.dailyTitle') },
        h('h2', { style: chartTitleStyle }, t('chart.dailyTitle')),
        h('p', { style: chartHintStyle }, t('chart.dailyHint')),
        list.length === 0 || !hasChars
          ? h('div', { style: chartEmptyStyle }, t('chart.empty'))
          : h('div', {
            role: 'img',
            'aria-label': t('chart.dailyAria', { days: fmtInt(list.length), chars: fmtInt(totalChars) }),
          }, h(ChartFrame, { values, scale, tooltipFor, labels }))
      )
    }

    function HourlyChart({ t, hours }) {
      const list = Array.isArray(hours) ? hours.map((value) => finiteOr(value, 0)) : []
      const valid = list.length === 24 ? list : new Array(24).fill(0)
      const totalChars = valid.reduce((sum, value) => sum + value, 0)
      const hasChars = valid.some((value) => value > 0)
      const scale = axisScale(Math.max(0, ...valid))
      const labels = valid.map((_, hour) => (hour === 0 || hour === 6 || hour === 12 || hour === 18 || hour === 23 ? String(hour) : ''))
      const tooltipFor = (index, value) => t('chart.hourTooltip', { hour: index, chars: fmtInt(value) })
      return h('section', { style: chartCardStyle, 'aria-label': t('chart.hoursTitle') },
        h('h2', { style: chartTitleStyle }, t('chart.hoursTitle')),
        h('p', { style: chartHintStyle }, t('chart.hoursHint')),
        hasChars
          ? h('div', {
            role: 'img',
            'aria-label': t('chart.hoursAria', { chars: fmtInt(totalChars) }),
          }, h(ChartFrame, { values: valid, scale, tooltipFor, labels }))
          : h('div', { style: chartEmptyStyle }, t('chart.empty'))
      )
    }

    function TopSessions({ t, sessions }) {
      const list = Array.isArray(sessions) ? sessions.filter((row) => row !== null && typeof row === 'object') : []
      const cellNumStyle = {
        textAlign: 'right',
        fontVariantNumeric: 'tabular-nums',
        whiteSpace: 'nowrap',
        color: theme.secondary,
      }
      const cellHeadStyle = { ...cellNumStyle }
      return h('section', { style: chartCardStyle, 'aria-label': t('sessions.title') },
        h('h2', { style: chartTitleStyle }, t('sessions.title')),
        h('p', { style: chartHintStyle }, t('sessions.hint')),
        list.length === 0
          ? h('div', { style: { ...chartEmptyStyle, paddingTop: 6, paddingBottom: 6 } }, t('sessions.empty'))
          : h('div', {
            role: 'table',
            'aria-label': t('sessions.title'),
            style: { display: 'flex', flexDirection: 'column' },
          },
            h('div', {
              role: 'row',
              style: {
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 1fr) 72px 56px',
                gap: 8,
                padding: '0 0 6px',
                fontSize: 11,
                lineHeight: '16px',
              },
            },
              h('span', { role: 'columnheader', style: { color: theme.secondary, minWidth: 0 } }, t('sessions.colSession')),
              h('span', { role: 'columnheader', style: cellHeadStyle }, t('sessions.colChars')),
              h('span', { role: 'columnheader', style: cellHeadStyle }, t('sessions.colMessages'))
            ),
            list.map((row, index) => {
              const id = typeof row.sessionId === 'string' ? row.sessionId : ''
              const title = typeof row.title === 'string' && row.title.trim() !== '' ? row.title : ''
              const display = title !== '' ? title : shortSessionId(id)
              return h('div', {
                key: id !== '' ? id : String(index),
                role: 'row',
                title: id,
                style: {
                  display: 'grid',
                  gridTemplateColumns: 'minmax(0, 1fr) 72px 56px',
                  gap: 8,
                  alignItems: 'center',
                  padding: '7px 0',
                  borderTop: '1px solid ' + theme.border1,
                  fontSize: 12,
                  lineHeight: '18px',
                },
              },
                h('span', { role: 'cell', style: { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, display),
                h('span', { role: 'cell', style: cellNumStyle }, fmtInt(row.chars)),
                h('span', { role: 'cell', style: cellNumStyle }, fmtInt(row.messages))
              )
            })
          )
      )
    }

    function StatCard({ t, label, value, hint }) {
      return h('div', { style: kpiCardStyle, title: hint },
        h('div', { style: { fontSize: 12, lineHeight: '18px', color: theme.secondary } }, label),
        h('div', {
          style: {
            marginTop: 4,
            fontSize: 22,
            fontWeight: 600,
            lineHeight: '30px',
            fontVariantNumeric: 'tabular-nums',
            overflowWrap: 'anywhere',
          },
        }, value)
      )
    }

    function HumanInputPage(props) {
      const t = typeof props.t === 'function' ? props.t : (key) => key
      const [data, setData] = React.useState(null)
      const [error, setError] = React.useState(null)
      const [inFlight, setInFlight] = React.useState(false)
      const [range, setRange] = React.useState('7d')
      const sequenceRef = React.useRef(0)
      const abortRef = React.useRef(null)
      const timerRef = React.useRef(null)
      const mountedRef = React.useRef(true)

      const load = React.useCallback((refresh) => {
        if (timerRef.current !== null) {
          clearTimeout(timerRef.current)
          timerRef.current = null
        }
        if (abortRef.current !== null) {
          try {
            abortRef.current.abort()
          } catch {
            // The previous request has already settled.
          }
        }
        const controller = typeof AbortController === 'function' ? new AbortController() : null
        abortRef.current = controller
        const sequence = ++sequenceRef.current
        setInFlight(true)
        setError(null)
        const url = '/api/human-input/overview' + (refresh ? '?refresh=1' : '')
        const options = {
          method: 'GET',
          cache: 'no-store',
          credentials: 'same-origin',
          headers: { accept: 'application/json' },
        }
        if (controller !== null) options.signal = controller.signal
        Promise.resolve()
          .then(() => fetch(url, options))
          .then((response) => {
            if (!response.ok) throw new Error('HTTP ' + response.status)
            return response.json()
          })
          .then((payload) => {
            if (!mountedRef.current || sequence !== sequenceRef.current) return
            abortRef.current = null
            setInFlight(false)
            setData(payload !== null && typeof payload === 'object' ? payload : null)
            if (payload !== null && typeof payload === 'object' && payload.available !== false && payload.scanning === true) {
              timerRef.current = setTimeout(() => {
                timerRef.current = null
                if (mountedRef.current) load(false)
              }, 800)
            }
          })
          .catch((reason) => {
            if (!mountedRef.current || sequence !== sequenceRef.current) return
            if (controller !== null && controller.signal.aborted) return
            abortRef.current = null
            setInFlight(false)
            setError(reason instanceof Error ? reason.message : String(reason))
          })
      }, [])

      React.useEffect(() => {
        mountedRef.current = true
        load(false)
        return () => {
          mountedRef.current = false
          sequenceRef.current += 1
          if (timerRef.current !== null) {
            clearTimeout(timerRef.current)
            timerRef.current = null
          }
          if (abortRef.current !== null) {
            try {
              abortRef.current.abort()
            } catch {
              // Already settled.
            }
            abortRef.current = null
          }
        }
      }, [load])

      const retry = React.useCallback(() => {
        setData(null)
        load(true)
      }, [load])
      const refresh = React.useCallback(() => {
        setData(null)
        load(true)
      }, [load])

      const scanning = data !== null && data.available !== false && data.scanning === true
      const unavailable = data !== null && data.available === false
      const totals = data?.totals !== null && typeof data?.totals === 'object' ? data.totals : null

      const notes = []
      if (data !== null && finiteOr(data.errors, 0) > 0) notes.push(t('status.errors', { errors: fmtInt(data.errors) }))
      if (data !== null && finiteOr(data.skipped, 0) > 0) notes.push(t('status.skipped', { skipped: fmtInt(data.skipped) }))
      if (data !== null && typeof data.scannedAt === 'number' && data.scanning !== true && data.available !== false) {
        notes.push(t('status.updatedAt', { time: fmtDateTime(data.scannedAt) }))
      }

      let body
      if (error !== null) {
        body = h('div', { style: errorBannerStyle, role: 'alert' },
          h('div', { style: { flex: '1 1 240px', minWidth: 0, color: theme.error, fontSize: 12, lineHeight: '18px' } },
            h('div', { style: { fontWeight: 500 } }, t('status.error')),
            h('div', { style: { color: theme.secondary, overflowWrap: 'anywhere' } }, t('status.errorDetail', { detail: error }))
          ),
          h(HiButton, { style: retryButtonStyle, hoverStyle: subtleButtonHoverStyle, onClick: retry }, t('action.retry'))
        )
      } else if (data === null || scanning) {
        body = h('div', { style: { ...chartCardStyle, padding: '14px 16px' } },
          h('div', { style: { fontSize: 13, lineHeight: '20px', color: theme.primary, fontWeight: 500 } },
            data === null ? t('status.loading') : t('status.scanning')
          ),
          data !== null && finiteOr(data.total, 0) > 0
            ? h('div', { style: { marginTop: 4, fontSize: 12, lineHeight: '18px', color: theme.secondary, fontVariantNumeric: 'tabular-nums' } },
                t('status.progress', { scanned: fmtInt(data.scanned), total: fmtInt(data.total) })
              )
            : null,
          h(ProgressBar, { scanned: data?.scanned ?? 0, total: data?.total ?? 0, label: t('status.scanning') }),
          h('div', { style: { marginTop: 8, fontSize: 11, lineHeight: '16px', color: theme.secondary } }, t('status.scanNote'))
        )
      } else if (unavailable) {
        body = h('div', { style: { ...chartCardStyle, padding: '14px 16px' } },
          h('div', { style: { fontSize: 12, lineHeight: '18px', color: theme.secondary } }, t('status.unavailable'))
        )
      } else if (totals !== null) {
        const allDaily = Array.isArray(data.daily)
          ? data.daily.filter((entry) => entry !== null && typeof entry === 'object')
          : []
        const selectedDays = range === 'today' ? 1 : range === '30d' ? 30 : 7
        const rangeDays = allDaily.slice(-selectedDays)
        let rangeChars = 0
        let rangeMessages = 0
        let activeDays = 0
        const hourlyChars = new Array(24).fill(0)
        const sessionMap = new Map()
        for (const day of rangeDays) {
          const dayMessages = finiteOr(day.messages, 0)
          rangeChars += finiteOr(day.chars, 0)
          rangeMessages += dayMessages
          if (dayMessages > 0) activeDays += 1
          const hours = Array.isArray(day.hourChars) ? day.hourChars : []
          for (let hour = 0; hour < 24; hour += 1) hourlyChars[hour] += finiteOr(hours[hour], 0)
          const daySessions = Array.isArray(day.sessions) ? day.sessions : []
          for (const row of daySessions) {
            if (row === null || typeof row !== 'object') continue
            const id = typeof row.sessionId === 'string' ? row.sessionId : ''
            if (id === '') continue
            const entry = sessionMap.get(id) ?? { sessionId: id, title: undefined, chars: 0, messages: 0 }
            if (typeof row.title === 'string' && row.title !== '') entry.title = row.title
            entry.chars += finiteOr(row.chars, 0)
            entry.messages += finiteOr(row.messages, 0)
            sessionMap.set(id, entry)
          }
        }
        const topSessions = [...sessionMap.values()]
          .sort((a, b) => b.chars - a.chars
            || b.messages - a.messages
            || String(a.sessionId).localeCompare(String(b.sessionId)))
          .slice(0, 20)
        const cards = [
          { key: 'chars', label: t('metric.chars'), value: fmtInt(rangeChars) },
          { key: 'messages', label: t('metric.messages'), value: fmtInt(rangeMessages) },
          { key: 'avgMessage', label: t('metric.avgMessage'), value: fmtAvg(rangeMessages > 0 ? rangeChars / rangeMessages : 0), hint: t('metric.avgMessageHint') },
          { key: 'activeDays', label: t('metric.activeDays'), value: fmtInt(activeDays) },
          { key: 'sessions', label: t('metric.sessions'), value: fmtInt(sessionMap.size) },
        ]
        body = h(React.Fragment, null,
          h('div', {
            style: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
          },
            h('div', {
              role: 'group',
              'aria-label': t('range.label'),
              style: { display: 'inline-flex', gap: 4 },
            }, RANGE_OPTIONS.map((option) => {
              const active = range === option.key
              return h(HiButton, {
                key: option.key,
                'aria-pressed': active,
                onClick: () => setRange(option.key),
                style: {
                  ...subtleButtonStyle,
                  background: active ? theme.layer2 : 'transparent',
                  borderColor: active ? theme.brand : theme.border2,
                  color: active ? theme.primary : theme.secondary,
                  cursor: 'pointer',
                },
                hoverStyle: active ? undefined : subtleButtonHoverStyle,
              }, t(option.labelKey))
            })),
            h('span', {
              style: {
                ...smallLabelStyle,
                marginLeft: 'auto',
                textAlign: 'right',
                fontVariantNumeric: 'tabular-nums',
              },
            }, t('summary.lifetime', {
              chars: fmtInt(totals.chars),
              messages: fmtInt(totals.messages),
              sessions: fmtInt(totals.sessions),
            }))
          ),
          h('div', {
            style: {
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(148px, 1fr))',
              gap: 10,
              marginBottom: 18,
            },
          }, cards.map((card) => h(StatCard, {
            key: card.key,
            t,
            label: card.label,
            value: card.value,
            hint: card.hint,
          }))),
          h('div', {
            style: {
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
              gap: 12,
              marginBottom: 12,
            },
          },
            h(DailyChart, { t, daily: rangeDays }),
            h(HourlyChart, { t, hours: hourlyChars })
          ),
          h(TopSessions, { t, sessions: topSessions })
        )
      } else {
        body = h('div', { style: { ...chartCardStyle, padding: '14px 16px' } },
          h('div', { style: { fontSize: 12, lineHeight: '18px', color: theme.secondary } }, t('status.error'))
        )
      }

      const refreshDisabled = inFlight || scanning
      return h('section', {
        'aria-label': t('title'),
        'data-human-input-page': 'true',
        style: pageRootStyle,
      },
        h('div', { style: pageScrollStyle },
          h('div', { style: pageContentStyle },
            h('header', {
              'data-window-drag': true,
              style: {
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 12,
                paddingTop: 'calc(28px + var(--dsh-frame-top-clearance, 0px))',
                paddingBottom: 20,
              },
            },
              h('div', { style: { flex: '1 1 260px', minWidth: 0 } },
                h(SectionHeader, { t, subtitle: t('page.subtitle') })
              ),
              h(HiButton, {
                style: { ...subtleButtonStyle, opacity: refreshDisabled ? 0.6 : 1, cursor: refreshDisabled ? 'default' : 'pointer' },
                hoverStyle: subtleButtonHoverStyle,
                disabled: refreshDisabled,
                onClick: refresh,
              }, refreshDisabled ? t('action.refreshing') : t('action.refresh'))
            ),
            notes.length > 0 && data !== null && data.available !== false
              ? h('div', { style: { ...notesRowStyle, marginBottom: 12 } }, notes.map((note, index) => h('span', { key: index }, note)))
              : null,
            body
          )
        )
      )
    }

    function HumanInputConfigCardInner(props) {
      const { form, t, view } = props
      const subscribe = React.useCallback(
        (listener) => (form !== undefined ? form.subscribe(listener) : NOOP),
        [form]
      )
      const getSnapshot = React.useCallback(
        () => (form !== undefined ? form.getSnapshot() : undefined),
        [form]
      )
      const snapshot = React.useSyncExternalStore(subscribe, getSnapshot)
      const [pending, setPending] = React.useState(false)
      const [failure, setFailure] = React.useState(null)
      const mountedRef = React.useRef(true)
      React.useEffect(() => {
        mountedRef.current = true
        return () => {
          mountedRef.current = false
        }
      }, [])

      const ready = snapshot !== undefined && snapshot.status === 'ready'
      const writable = snapshot !== undefined && snapshot.writable === true
      const checked = ready ? readShowSidebarEntry(snapshot.value) : true
      const disabled = !ready || !writable || pending || form === undefined

      const toggle = () => {
        if (disabled) return
        setPending(true)
        setFailure(null)
        Promise.resolve(form.set('showSidebarEntry', !checked))
          .then((accepted) => {
            if (!mountedRef.current) return
            if (accepted !== true) setFailure(t('config.saveFailed'))
          })
          .catch((reason) => {
            if (!mountedRef.current) return
            setFailure(t('config.saveFailed') + ' — ' + (reason instanceof Error ? reason.message : String(reason)))
          })
          .finally(() => {
            if (mountedRef.current) setPending(false)
          })
      }

      if (view === 'summary') return null

      let status = null
      if (failure !== null) {
        status = h('div', { role: 'alert', style: { marginTop: 3, fontSize: 12, lineHeight: '16px', color: theme.error } }, failure)
      } else if (form === undefined || snapshot === undefined || snapshot.status === 'unavailable') {
        status = h('div', { style: smallLabelStyle }, t('config.unavailable'))
      } else if (snapshot.status === 'loading') {
        status = h('div', { style: smallLabelStyle }, t('config.loading'))
      } else if (!snapshot.writable) {
        status = h('div', { style: smallLabelStyle }, t('config.readonly'))
      } else if (pending) {
        status = h('div', { style: smallLabelStyle }, t('config.saving'))
      }

      return h('div', {
        'data-human-input-config': 'true',
        style: { boxSizing: 'border-box', padding: '10px 0' },
      },
        h('div', {
          style: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            minWidth: 0,
          },
        },
          h('div', { style: { display: 'flex', flexDirection: 'column', gap: 2, flex: '1 1 auto', minWidth: 0, textAlign: 'left' } },
            h('span', {
              id: 'human-input-config-title',
              style: { fontSize: 13, fontWeight: 500, lineHeight: '20px', color: theme.primary },
            }, t('config.title')),
            h('span', {
              id: 'human-input-config-desc',
              style: { fontSize: 12, lineHeight: '18px', color: theme.secondary },
            }, t('config.description'))
          ),
          h(HiButton, {
            role: 'switch',
            'aria-checked': checked,
            'aria-labelledby': 'human-input-config-title',
            'aria-describedby': 'human-input-config-desc',
            disabled,
            title: t('config.title'),
            style: {
              ...switchButtonStyle,
              opacity: disabled ? 0.55 : 1,
              cursor: disabled ? 'default' : 'pointer',
            },
            hoverStyle: disabled ? undefined : switchHoverStyle,
            onClick: toggle,
          },
            h('span', {
              style: {
                ...switchTrackStyle,
                background: checked ? theme.brand : theme.layer1,
              },
            }, h('span', {
              style: {
                ...switchKnobStyle,
                marginLeft: checked ? 16 : 0,
                background: checked ? theme.base : theme.secondary,
                transition: 'margin-left 120ms ease',
              },
            }))
          )
        ),
        status
      )
    }

    function makeConfigCard(form) {
      return function HumanInputConfigCard(props) {
        return h(HumanInputConfigCardInner, { ...props, form })
      }
    }

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, DICT), 'human-input: dictionaries')

      ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
        name: 'conversation.composer.dock',
        id: 'human-input',
        order: 2,
        locale: NS,
      }, HumanInputPill))

      let showSidebarEntry = true
      let formController
      let unsubscribeForm = NOOP
      let disposeFormRegistration = NOOP
      let disposed = false
      let mainDeclared = false
      let sidebarDeclared = false
      let mainEntry = null
      let sidebarEntry = null
      let configEntry = null
      let pendingSync = false

      const switchToConversationIfActive = () => {
        try {
          const layout = ctx.get('layout')
          const info = layout?.panelInfo?.getSnapshot?.()
          if (info !== undefined && info.activePanelId === 'human-input') {
            layout.selectPanel(null)
          }
        } catch {
          // Losing the active panel is the fallback; the layout retains valid state on its own.
        }
      }

      const removeMain = () => {
        const entry = mainEntry
        mainEntry = null
        if (entry !== null) {
          try {
            entry()
          } catch {
            // Already disposed.
          }
        }
      }
      const removeSidebar = () => {
        const entry = sidebarEntry
        sidebarEntry = null
        if (entry !== null) {
          try {
            entry()
          } catch {
            // Already disposed.
          }
        }
      }
      const removeConfigEntry = () => {
        const entry = configEntry
        configEntry = null
        if (entry !== null) {
          try {
            entry()
          } catch {
            // Already disposed.
          }
        }
      }
      const releaseFormSubscription = () => {
        const unsubscribe = unsubscribeForm
        unsubscribeForm = NOOP
        if (unsubscribe === NOOP) return
        try {
          unsubscribe()
        } catch {
          // The form already discarded this listener.
        }
      }
      const releaseFormRegistration = () => {
        const watcher = disposeFormRegistration
        disposeFormRegistration = NOOP
        removeConfigEntry()
        if (watcher === NOOP) return
        try {
          watcher()
        } catch {
          // The owning scope may already have released it.
        }
      }

      const syncEntries = () => {
        if (disposed) return
        if (showSidebarEntry && !mainDeclared && !sidebarDeclared) return
        if (!showSidebarEntry) {
          if (mainEntry !== null || sidebarEntry !== null) switchToConversationIfActive()
          removeMain()
          removeSidebar()
          return
        }
        if (mainDeclared && mainEntry === null) {
          try {
            mainEntry = ctx.slots.register({
              name: 'main',
              key: 'human-input',
              locale: NS,
            }, HumanInputPage)
          } catch (error) {
            console.warn('[human-input] main panel registration failed', error)
          }
        }
        if (sidebarDeclared && sidebarEntry === null) {
          try {
            sidebarEntry = ctx.slots.register({
              name: 'sidebar.panellist',
              id: 'human-input',
              order: 21,
              label: () => ctx.locale.bind(NS)('title'),
              locale: NS,
            }, SidebarIcon)
          } catch (error) {
            console.warn('[human-input] sidebar entry registration failed', error)
          }
        }
      }

      const scheduleSync = () => {
        if (pendingSync) return
        pendingSync = true
        const run = () => {
          pendingSync = false
          try {
            syncEntries()
          } catch (error) {
            console.warn('[human-input] slot sync failed', error)
          }
        }
        if (typeof queueMicrotask === 'function') queueMicrotask(run)
        else Promise.resolve().then(run)
      }

      const readForm = () => {
        if (formController === undefined) return
        let next = true
        try {
          const snapshot = formController.getSnapshot()
          if (snapshot !== undefined && snapshot.status === 'ready') {
            next = readShowSidebarEntry(snapshot.value)
          }
        } catch {
          next = true
        }
        if (next === showSidebarEntry) return
        showSidebarEntry = next
        scheduleSync()
      }

      ctx.slots.inject('main', () => {
        mainDeclared = true
        scheduleSync()
        return () => {
          mainDeclared = false
          removeMain()
        }
      })
      ctx.slots.inject('sidebar.panellist', () => {
        sidebarDeclared = true
        scheduleSync()
        return () => {
          sidebarDeclared = false
          removeSidebar()
        }
      })
      ctx.effect(() => () => {
        disposed = true
        mainDeclared = false
        sidebarDeclared = false
        removeMain()
        removeSidebar()
        removeConfigEntry()
        releaseFormSubscription()
        releaseFormRegistration()
      }, 'human-input: sidebar registration cleanup')

      ctx.inject(['configForms'], (scope) => {
        const forms = scope.configForms
        if (forms === undefined || typeof forms.get !== 'function' || typeof forms.whileServed !== 'function') return
        let form
        try {
          form = forms.get(ROW_ID)
        } catch (error) {
          console.warn('[human-input] config form unavailable', error)
          return
        }
        if (form === undefined) return
        formController = form
        releaseFormSubscription()
        try {
          unsubscribeForm = form.subscribe(() => readForm())
        } catch {
          unsubscribeForm = NOOP
        }
        readForm()

        try {
          const watcher = forms.whileServed([ROW_ID], () => scope.slots.inject('plugins.bundle.config', () => {
            if (configEntry === null) {
              try {
                configEntry = scope.slots.register({
                  name: 'plugins.bundle.config',
                  key: PACKAGE,
                  locale: NS,
                }, makeConfigCard(form))
              } catch (error) {
                console.warn('[human-input] configuration card registration failed', error)
              }
            }
            return () => {
              removeConfigEntry()
            }
          }))
          disposeFormRegistration = watcher
          scope.effect(() => () => {
            if (disposeFormRegistration !== watcher) return
            disposeFormRegistration = NOOP
            removeConfigEntry()
            try {
              watcher()
            } catch {
              // The watcher may already have been released by its owner.
            }
          }, 'human-input: configuration watcher')
        } catch (error) {
          console.warn('[human-input] configuration card watcher failed', error)
        }

        scope.effect(() => () => {
          releaseFormSubscription()
        }, 'human-input: configuration subscription')
      })
    }

    return { name: NS, inject: ['slots', 'locale'], apply }
  },
})
