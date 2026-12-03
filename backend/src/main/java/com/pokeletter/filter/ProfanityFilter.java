package com.pokeletter.filter;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.Collection;
import java.util.List;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

/**
 * 사전 기반 욕설·음담패설 감지와 마스킹 (POL-FLT).
 *
 * <p>공백·특수문자·숫자 끼워 넣기를 지운 뒤 사전 단어가 들어 있는지 본다 (POL-FLT-04). 사전은
 * {@code filter/words.txt}에 한 줄에 한 단어로 두고 출처·라이선스를 같이 적는다 (POL-FLT-05).
 *
 * <ul>
 * <li>트리 주인 닉네임: 감지되면 거절한다 ({@link #contains}, POL-FLT-06)
 * <li>메시지 닉네임·내용: 원문 위치를 같은 길이의 {@code *}로 가린다 ({@link #mask}, POL-FLT-02, 03)
 * </ul>
 */
@Component
public class ProfanityFilter {

	private static final String DICTIONARY = "filter/words.txt";

	private static final int MASK = '*';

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

	/**
	 * 감지된 단어를 원문 위치에서 {@code *}로 가린다. 단어 사이에 끼워 넣은 특수문자·숫자도 함께 가리고, 공백과 줄바꿈은
	 * 남긴다. 코드 포인트 하나를 {@code *} 하나로 바꾸므로 글자 수가 바뀌지 않는다 (POL-FLT-03). 감지되지 않으면 원문을
	 * 그대로 돌려준다.
	 */
	public String mask(String text) {
		int[] original = text.codePoints().toArray();
		// 정규화한 글자 i가 원문의 몇 번째 코드 포인트였는지
		int[] position = new int[original.length];
		StringBuilder normalized = new StringBuilder(original.length);
		int count = 0;
		for (int i = 0; i < original.length; i++) {
			if (Character.isLetter(original[i])) {
				normalized.appendCodePoint(Character.toLowerCase(original[i]));
				position[count++] = i;
			}
		}
		int[] letters = normalized.codePoints().toArray();
		boolean[] masked = new boolean[original.length];
		boolean found = false;
		for (String word : words) {
			int[] target = word.codePoints().toArray();
			for (int start = indexOf(letters, target, 0); start >= 0; start = indexOf(letters, target, start + 1)) {
				int from = position[start];
				int to = position[start + target.length - 1];
				for (int i = from; i <= to; i++) {
					masked[i] = !Character.isWhitespace(original[i]);
				}
				found = true;
			}
		}
		if (!found) {
			return text;
		}
		StringBuilder result = new StringBuilder(text.length());
		for (int i = 0; i < original.length; i++) {
			result.appendCodePoint(masked[i] ? MASK : original[i]);
		}
		return result.toString();
	}

	/** 글자(한글 자모 포함)만 남기고 소문자로 바꾼다. 공백·특수문자·숫자 끼워 넣기를 지운다. 코드 포인트 단위로 바꾼다. */
	static String normalize(String text) {
		StringBuilder builder = new StringBuilder(text.length());
		text.codePoints().filter(Character::isLetter).map(Character::toLowerCase).forEach(builder::appendCodePoint);
		return builder.toString();
	}

	private static int indexOf(int[] source, int[] target, int from) {
		outer: for (int i = from; i <= source.length - target.length; i++) {
			for (int j = 0; j < target.length; j++) {
				if (source[i + j] != target[j]) {
					continue outer;
				}
			}
			return i;
		}
		return -1;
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
