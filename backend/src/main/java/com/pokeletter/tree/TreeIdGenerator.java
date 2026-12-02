package com.pokeletter.tree;

import java.security.SecureRandom;
import org.springframework.stereotype.Component;

/** 트리 공유 ID. 추측하기 어려운 영숫자 10자 (POL-TRE-03). */
@Component
class TreeIdGenerator {

	private static final String ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

	private static final int LENGTH = 10;

	private final SecureRandom random = new SecureRandom();

	String next() {
		StringBuilder builder = new StringBuilder(LENGTH);
		for (int i = 0; i < LENGTH; i++) {
			builder.append(ALPHABET.charAt(random.nextInt(ALPHABET.length())));
		}
		return builder.toString();
	}

}
