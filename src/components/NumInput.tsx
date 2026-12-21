import { useEffect, useState } from 'react'

interface NumInputProps {
  value: number
  onChange: (n: number) => void
  /** 输入模式：numeric 显示数字键盘，decimal 显示带小数点的键盘 */
  inputMode?: 'numeric' | 'decimal'
  className?: string
  ariaLabel?: string
}

/**
 * 可自由编辑的数字输入框：
 * - 聚焦时文本原样编辑，可以清空、可以改写，不会被 0 卡住
 * - 输入合法数字时立即同步给父组件
 * - 失焦时若内容为空/非法则恢复为上次有效值
 */
export default function NumInput({ value, onChange, inputMode = 'decimal', className, ariaLabel }: NumInputProps) {
  const [text, setText] = useState(String(value))
  const [focused, setFocused] = useState(false)

  // 仅在未聚焦且外部值变化时同步，避免打断输入
  useEffect(() => {
    if (!focused) setText(String(value))
  }, [value, focused])

  return (
    <input
      type="text"
      inputMode={inputMode}
      pattern="[0-9]*"
      className={className}
      aria-label={ariaLabel}
      value={text}
      onFocus={() => setFocused(true)}
      onBlur={() => {
        setFocused(false)
        const n = parseFloat(text)
        if (text.trim() === '' || Number.isNaN(n)) {
          setText(String(value))
        } else {
          setText(String(n))
          onChange(n)
        }
      }}
      onChange={(e) => {
        setText(e.target.value)
        const n = parseFloat(e.target.value)
        if (!Number.isNaN(n)) onChange(n)
      }}
    />
  )
}
