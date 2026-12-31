/**
 * The message of a failed request, or '' when it has none. A dropped connection or a server error rejects with a
 * request object, which React cannot show.
 *
 * @param {*} error What wp.ajax or a promise rejected with.
 */
export const errorText = (error) => {
	const text = 'string' === typeof error ? error : error?.message;
	return 'string' === typeof text ? text : '';
};
