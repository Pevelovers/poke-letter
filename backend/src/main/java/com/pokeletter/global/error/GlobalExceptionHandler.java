package com.pokeletter.global.error;

import java.util.LinkedHashMap;
import java.util.Map;
import com.pokeletter.global.ratelimit.TooManyRequestsException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.MessageSourceResolvable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/**
 * 컨트롤러에서 난 예외를 공통 에러 형식({@link ErrorResponse})으로 바꾼다.
 *
 * <ul>
 * <li>{@link ApiException}: {@link ErrorCode}의 상태와 문구
 * <li>Spring MVC 표준 예외: 원래 HTTP 상태를 유지한다. 400은 {@code INVALID_INPUT}, 404는 {@code NOT_FOUND}, 그 외는
 * 상태 이름(예: {@code METHOD_NOT_ALLOWED})을 코드로 쓴다
 * <li>그 밖의 예외: 500 {@code INTERNAL_ERROR}. 내부 정보는 응답에 넣지 않고 로그로만 남긴다
 * </ul>
 *
 * <p>인증·권한 예외는 Spring Security가 처리하도록 다시 던진다 ({@link JsonSecurityErrorHandler}).
 */
@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

	private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

	@ExceptionHandler(ApiException.class)
	ResponseEntity<ErrorResponse> handleApiException(ApiException exception) {
		ErrorCode code = exception.errorCode();
		ResponseEntity.BodyBuilder response = ResponseEntity.status(code.status());
		if (exception instanceof TooManyRequestsException tooMany) {
			response.header(HttpHeaders.RETRY_AFTER, String.valueOf(tooMany.retryAfterSeconds()));
		}
		return response.body(new ErrorResponse(code.name(), code.message(), exception.fields()));
	}

	@ExceptionHandler({ AccessDeniedException.class, AuthenticationException.class })
	void rethrowSecurityException(RuntimeException exception) {
		throw exception;
	}

	@ExceptionHandler(Exception.class)
	ResponseEntity<ErrorResponse> handleUnexpected(Exception exception) {
		log.error("처리하지 못한 예외", exception);
		return toResponse(ErrorCode.INTERNAL_ERROR);
	}

	@Override
	protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException exception,
			HttpHeaders headers, HttpStatusCode status, WebRequest request) {
		Map<String, String> fields = new LinkedHashMap<>();
		for (FieldError error : exception.getBindingResult().getFieldErrors()) {
			fields.putIfAbsent(error.getField(), error.getDefaultMessage());
		}
		return invalidInput(fields, headers);
	}

	@Override
	protected ResponseEntity<Object> handleHandlerMethodValidationException(HandlerMethodValidationException exception,
			HttpHeaders headers, HttpStatusCode status, WebRequest request) {
		Map<String, String> fields = new LinkedHashMap<>();
		exception.getParameterValidationResults()
			.forEach(result -> result.getResolvableErrors()
				.stream()
				.map(MessageSourceResolvable::getDefaultMessage)
				.findFirst()
				.ifPresent(message -> fields.putIfAbsent(result.getMethodParameter().getParameterName(), message)));
		return invalidInput(fields, headers);
	}

	/** 위에서 따로 다루지 않은 Spring MVC 표준 예외. 본문을 공통 에러 형식으로 바꾼다. */
	@Override
	protected ResponseEntity<Object> handleExceptionInternal(Exception exception, Object body, HttpHeaders headers,
			HttpStatusCode statusCode, WebRequest request) {
		HttpStatus status = HttpStatus.resolve(statusCode.value());
		if (status == null || status.is5xxServerError()) {
			log.error("처리하지 못한 예외", exception);
			return new ResponseEntity<>(errorBody(ErrorCode.INTERNAL_ERROR), headers, ErrorCode.INTERNAL_ERROR.status());
		}
		ErrorResponse errorBody = switch (status) {
			case BAD_REQUEST -> errorBody(ErrorCode.INVALID_INPUT);
			case NOT_FOUND -> errorBody(ErrorCode.NOT_FOUND);
			default -> ErrorResponse.of(status.name(), status.getReasonPhrase());
		};
		return new ResponseEntity<>(errorBody, headers, status);
	}

	private static ResponseEntity<Object> invalidInput(Map<String, String> fields, HttpHeaders headers) {
		ErrorCode code = ErrorCode.INVALID_INPUT;
		return new ResponseEntity<>(new ErrorResponse(code.name(), code.message(), fields.isEmpty() ? null : fields),
				headers, code.status());
	}

	private static ResponseEntity<ErrorResponse> toResponse(ErrorCode code) {
		return ResponseEntity.status(code.status()).body(errorBody(code));
	}

	private static ErrorResponse errorBody(ErrorCode code) {
		return ErrorResponse.of(code.name(), code.message());
	}

}
