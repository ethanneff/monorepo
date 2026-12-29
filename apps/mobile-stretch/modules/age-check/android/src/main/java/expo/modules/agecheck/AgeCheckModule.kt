package expo.modules.agecheck

import com.google.android.play.agesignals.AgeSignalsException
import com.google.android.play.agesignals.AgeSignalsManagerFactory
import com.google.android.play.agesignals.ApplicableAgeFeaturesRequest
import com.google.android.play.agesignals.model.ApplicableAgeFeature
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.exception.toCodedException
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Whether the law where someone lives makes Google Play share their age. It
 * shows nothing. expo-age-range 58 can't ask this yet: without it, Google would
 * ask people everywhere else to share their age. Once it can, delete this module.
 */
class AgeCheckModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("AgeCheck")

    AsyncFunction("isSharingMandatoryAsync") { promise: Promise ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()

      AgeSignalsManagerFactory.create(context.applicationContext)
        .getApplicableAgeFeatures(ApplicableAgeFeaturesRequest.builder().build())
        .addOnSuccessListener { result ->
          promise.resolve(result.features().contains(ApplicableAgeFeature.MANDATORY_SHARING))
        }
        .addOnFailureListener { error ->
          promise.reject(
            if (error is AgeSignalsException) {
              CodedException(error.errorCode.toString(), error.message, error)
            } else {
              error.toCodedException()
            }
          )
        }
    }
  }
}
