package com.pokeletter.publicletter;

import java.time.Instant;

/** 답장 하나의 근거: 트리 주인이 숨기지 않은 편지를 보낸 포켓몬과 그중 가장 이른 편지 시각. */
public record ReplySource(Integer dexNo, Instant firstLetterAt) {
}
