# Flaky tests

A test that passes and fails with no code change hides real failures. Rules:

1. **Find it.** A test that fails in one run and passes in the next, with no code change, is flaky.
2. **Do not hide it with a global retry.** Reruns are allowed only on a named test, and only with a ticket:

   ```python
   @pytest.mark.flaky(reruns=2, reruns_delay=2)   # TCL-123: payroll list loads slowly after calculation
   def test_...
   ```
3. **Fix the cause** (a wait on the wrong thing, shared data, a slow endpoint). Remove the marker when fixed.
4. A marked test that still fails after its reruns is a real failure and fails the build.
5. Review the list monthly; no marker stays longer than one release.
