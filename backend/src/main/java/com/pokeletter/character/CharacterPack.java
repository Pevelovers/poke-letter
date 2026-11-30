package com.pokeletter.character;

import java.util.Locale;

/** 활성 캐릭터 팩 (POL-IP-02). 삭제 요청을 받으면 {@link #ORNAMENT}로 바꿔 운영을 이어 간다. */
public enum CharacterPack {

	POKEMON, ORNAMENT;

	/** API와 {@code characters.pack}에 쓰는 값 ({@code pokemon}, {@code ornament}). */
	public String id() {
		return name().toLowerCase(Locale.ROOT);
	}

}
