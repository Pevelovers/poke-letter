package com.pokeletter.filter;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.Collection;
import java.util.List;
import java.util.Locale;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

/**
 * 사전 기반 욕설·음담패설 감지 (POL-FLT). 지금은 트리 주인 닉네임 거절(POL-FLT-06)에만 쓴다.
 *
 * <p>공백·특수문자·숫자 끼워 넣기를 지운 뒤 사전 단어가 들어 있는지 본다 (POL-FLT-04). 사전은
 * {@code filter/words.txt}에 한 줄에 한 단어로 둔다. 사전 내용과 출처·라이선스 기록, 메시지 마스킹은 #16에서 채운다
 * (POL-FLT-02, 05).
 */
@Component
public class ProfanityFilter {

	private static final String DICTIONARY = "filter/words.txt";

	private final List<String> words;

	public ProfanityFilter() {
		this(load());
	}

	ProfanityFilter(Collection<String> words) {
		this.words = words.stream().map(ProfanityFilter::normalize).filter(word -> !word.isEmpty()).toList();
	}

	/** 사전 단어가 하나라도 있으면 {@code true}. 어떤 단어인지는 알려 주지 않는다 (POL-FLT-06). */
	public boolean contains(String text) {
		String normalized = normalize(text);
		return words.stream().anyMatch(normalized::contains);
	}

	/** 글자(한글 자모 포함)만 남기고 소문자로 바꾼다. 공백·특수문자·숫자 끼워 넣기를 지운다. */
	static String normalize(String text) {
		StringBuilder builder = new StringBuilder(text.length());
		text.codePoints().filter(Character::isLetter).forEach(builder::appendCodePoint);
		return builder.toString().toLowerCase(Locale.ROOT);
	}

	private static List<String> load() {
		try (BufferedReader reader = new BufferedReader(
				new InputStreamReader(new ClassPathResource(DICTIONARY).getInputStream(), StandardCharsets.UTF_8))) {
			return reader.lines().map(String::strip).filter(line -> !line.isEmpty() && !line.startsWith("#")).toList();
		}
		catch (IOException exception) {
			throw new UncheckedIOException("욕설 사전을 읽지 못했다: " + DICTIONARY, exception);
		}
	}

}
